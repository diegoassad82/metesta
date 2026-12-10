-- 017 — Lançamento: Membros Fundadores, valor em reais, "Sei fazer / Preciso de",
-- recompensa de indicação e selo "Pronto para orçamento".
-- NÃO altera lista_espera. Idempotente. Aplicar depois de 016.

insert into public.app_settings (key, value) values
  ('founder_slots', '100'),
  ('referral_needed', '3'),
  ('referral_reward', '15'),
  ('ready_for_quote_min_proofs', '3')
on conflict (key) do nothing;

-- ---------------------------------------------------------------------------
-- Membros Fundadores: os primeiros N verificados (admins não contam)
-- ---------------------------------------------------------------------------
alter table public.profiles
  add column if not exists founder_number integer unique,
  add column if not exists embaixador_at timestamptz;

create or replace function public.assign_founder_number()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_next integer;
begin
  if new.verification_status = 'verificado'
     and old.verification_status is distinct from 'verificado'
     and new.founder_number is null
     and coalesce(new.account_role, 'member') <> 'admin' then
    perform pg_advisory_xact_lock(hashtext('metesta_founder_number'));
    select coalesce(max(founder_number), 0) + 1 into v_next from public.profiles;
    if v_next <= public.app_setting_int('founder_slots', 0) then
      new.founder_number := v_next;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_assign_founder on public.profiles;
create trigger profiles_assign_founder
  before update of verification_status on public.profiles
  for each row execute function public.assign_founder_number();

create or replace function public.founders_status()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'slots', public.app_setting_int('founder_slots', 0),
    'taken', (select count(*) from public.profiles where founder_number is not null)
  );
$$;
revoke execute on function public.founders_status() from public;
grant execute on function public.founders_status() to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Valor de referência em reais do serviço (opcional, informado por quem publica)
-- ---------------------------------------------------------------------------
alter table public.posts
  add column if not exists valor_referencia_brl numeric(10, 2)
    check (valor_referencia_brl is null or (valor_referencia_brl >= 0 and valor_referencia_brl <= 100000));
grant insert (valor_referencia_brl), update (valor_referencia_brl) on public.posts to authenticated;

-- Quanto a própria conta recebeu e entregou em serviços (pelo valor de referência).
create or replace function public.my_value_summary()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  with t as (
    select p.valor_referencia_brl as valor,
           case when p.post_type = 'oferta' then c.owner_id else c.requester_id end as provider_id,
           case when p.post_type = 'oferta' then c.requester_id else c.owner_id end as client_id
    from public.connections c
    join public.posts p on p.id = c.post_id
    where c.status = 'concluida'
      and auth.uid() in (c.requester_id, c.owner_id)
  )
  select jsonb_build_object(
    'recebido_brl', coalesce(sum(valor) filter (where client_id = auth.uid()), 0),
    'entregue_brl', coalesce(sum(valor) filter (where provider_id = auth.uid()), 0),
    'trocas_recebidas', count(*) filter (where client_id = auth.uid()),
    'trocas_entregues', count(*) filter (where provider_id = auth.uid())
  )
  from t;
$$;
revoke execute on function public.my_value_summary() from public, anon;
grant execute on function public.my_value_summary() to authenticated;

-- ---------------------------------------------------------------------------
-- Selos públicos do perfil (sem expor colunas novas na tabela profiles)
-- ---------------------------------------------------------------------------
create or replace function public.public_badges(p_profile uuid)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'founder_number', p.founder_number,
    'embaixador', p.embaixador_at is not null,
    'pronto_orcamento', p.verification_status = 'verificado'
      and p.reputation_count >= public.app_setting_int('ready_for_quote_min_proofs', 3)
      and p.reputation_avg >= 4
  )
  from public.profiles p
  where p.id = p_profile and p.suspended_at is null;
$$;
revoke execute on function public.public_badges(uuid) from public;
grant execute on function public.public_badges(uuid) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Lista VIP: "Sei fazer / Preciso de" e controle da recompensa de indicação
-- ---------------------------------------------------------------------------
alter table public.lista_vip_origem
  add column if not exists sei_fazer text check (sei_fazer is null or char_length(sei_fazer) <= 300),
  add column if not exists preciso_de text check (preciso_de is null or char_length(preciso_de) <= 300),
  add column if not exists indicacao_recompensada_em timestamptz;

-- Quem trouxe N indicados que viraram membros verificados ganha TestaCoins
-- (pagos pelo Fundo Comunitário quando houver saldo) e o selo de Embaixador.
-- Só e-mails são casados com contas. Chamado pelo cron diário (service role).
create or replace function public.run_referral_rewards()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_needed integer := public.app_setting_int('referral_needed', 3);
  v_reward integer := public.app_setting_int('referral_reward', 0);
  v_cap integer := public.app_setting_int('balance_cap', 0);
  v_done integer := 0;
  r record;
  v_profile uuid;
  v_balance integer;
  v_amount integer;
  v_new integer;
  v_fund integer;
begin
  for r in
    select o.codigo, lower(o.contato) as contato
    from public.lista_vip_origem o
    where o.indicacao_recompensada_em is null
      and o.contato like '%@%'
      and (
        select count(*)
        from public.lista_vip_origem i
        join auth.users u on lower(u.email) = lower(i.contato)
        join public.profiles pf on pf.id = u.id
        where i.indicado_por = o.codigo
          and pf.verification_status = 'verificado'
          and pf.suspended_at is null
      ) >= v_needed
  loop
    select pf.id, pf.testacoins_balance into v_profile, v_balance
      from auth.users u
      join public.profiles pf on pf.id = u.id
      where lower(u.email) = r.contato
        and pf.verification_status = 'verificado'
        and pf.suspended_at is null
      for update of pf;
    if v_profile is null then continue; end if;

    v_amount := greatest(v_reward, 0);
    if v_cap > 0 then
      v_amount := least(v_amount, greatest(0, v_cap - v_balance));
    end if;
    update public.profiles
      set embaixador_at = coalesce(embaixador_at, now()),
          testacoins_balance = testacoins_balance + v_amount,
          updated_at = now()
      where id = v_profile
      returning testacoins_balance into v_new;

    if v_amount > 0 then
      select balance into v_fund from public.community_fund where id for update;
      if v_fund >= v_amount then
        perform public.fund_move(-v_amount, 'Recompensa de indicação', v_profile, null);
      end if;
      insert into public.testacoin_ledger (profile_id, entry_type, amount, balance_after, description)
      values (v_profile, 'ajuste', v_amount, v_new,
              'Recompensa por indicar ' || v_needed || ' membros verificados'
              || case when v_fund >= v_amount then ' · patrocinada pelo Fundo Comunitário' else '' end);
    end if;

    update public.lista_vip_origem set indicacao_recompensada_em = now() where codigo = r.codigo;
    v_done := v_done + 1;
    v_profile := null;
  end loop;
  return v_done;
end;
$$;
revoke execute on function public.run_referral_rewards() from public, anon, authenticated;
grant execute on function public.run_referral_rewards() to service_role;
