-- Me Testa — 014_diferenciais.sql
-- 1) Verificação transparente (motivo, datas, fila do admin, rascunho liberado ao aprovar)
-- 2) Anúncios que expiram + renovação
-- 3) Garantia de entrega: confirmação das duas partes, liberação automática, contestação, no-show
-- 4) Prova de Execução pública
-- 5) Testacoins que circulam: teto de saldo, Fundo Comunitário, bônus da 1ª troca, painel público
-- Idempotente. NÃO altera lista_espera. Aplicar depois de 013.

insert into public.app_settings (key, value) values
  ('balance_cap', '200'),
  ('first_exchange_bonus', '10'),
  ('post_ttl_days', '30'),
  ('auto_release_days', '7')
on conflict (key) do nothing;

-- Flag de transação usada só por funções do sistema (admin/cron) para transições especiais.
create or replace function public.is_system_context()
returns boolean
language sql
stable
as $$
  select coalesce(current_setting('metesta.system', true), '') = 'on';
$$;
revoke execute on function public.is_system_context() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Colunas novas
-- ---------------------------------------------------------------------------
alter table public.profiles
  add column if not exists verification_reason text,
  add column if not exists verification_updated_at timestamptz,
  add column if not exists no_show_count integer not null default 0,
  add column if not exists first_exchange_bonus_at timestamptz;

grant select (no_show_count) on public.profiles to anon, authenticated;

alter table public.posts
  add column if not exists expires_at timestamptz,
  add column if not exists expired_at timestamptz,
  add column if not exists awaiting_verification boolean not null default false;

update public.posts
  set expires_at = greatest(created_at + interval '30 days', now() + interval '7 days')
  where expires_at is null;

create index if not exists posts_expires_idx on public.posts (expires_at) where is_active;

grant insert (awaiting_verification) on public.posts to authenticated;

alter table public.connections
  add column if not exists requester_confirmed_at timestamptz,
  add column if not exists owner_confirmed_at timestamptz,
  add column if not exists confirm_requested_at timestamptz,
  add column if not exists disputed_at timestamptz,
  add column if not exists disputed_by uuid references public.profiles (id),
  add column if not exists dispute_reason text,
  add column if not exists dispute_resolved_at timestamptz,
  add column if not exists dispute_resolution text,
  add column if not exists auto_released_at timestamptz;

-- ---------------------------------------------------------------------------
-- Fundo Comunitário
-- ---------------------------------------------------------------------------
create table if not exists public.community_fund (
  id boolean primary key default true check (id),
  balance integer not null default 0 check (balance >= 0),
  updated_at timestamptz not null default now()
);
insert into public.community_fund (id, balance) values (true, 0) on conflict (id) do nothing;

create table if not exists public.community_fund_ledger (
  id uuid primary key default gen_random_uuid(),
  amount integer not null check (amount <> 0),
  reason text not null,
  profile_id uuid references public.profiles (id) on delete set null,
  connection_id uuid references public.connections (id) on delete set null,
  created_at timestamptz not null default now()
);
alter table public.community_fund enable row level security;
alter table public.community_fund_ledger enable row level security;
revoke all on public.community_fund from public, anon, authenticated;
revoke all on public.community_fund_ledger from public, anon, authenticated;

create or replace function public.fund_move(p_amount integer, p_reason text, p_profile uuid, p_connection uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_amount = 0 then return; end if;
  update public.community_fund set balance = balance + p_amount, updated_at = now() where id;
  insert into public.community_fund_ledger (amount, reason, profile_id, connection_id)
  values (p_amount, p_reason, p_profile, p_connection);
end;
$$;
revoke execute on function public.fund_move(integer, text, uuid, uuid) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 1) Verificação: dados da própria conta + fila do admin
-- ---------------------------------------------------------------------------
create or replace function public.my_account()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'id', p.id,
    'testacoins_balance', p.testacoins_balance,
    'available_testacoins', public.available_testacoins(p.id),
    'role', p.account_role,
    'suspended_at', p.suspended_at,
    'suspension_reason', p.suspension_reason,
    'terms_accepted_at', p.terms_accepted_at,
    'contact_channel', pp.contact_channel,
    'verification_reason', p.verification_reason,
    'verification_updated_at', p.verification_updated_at,
    'verification_submitted_at', ip.submitted_at
  )
  from public.profiles p
  left join public.profile_private pp on pp.profile_id = p.id
  left join public.identity_private ip on ip.profile_id = p.id
  where p.id = auth.uid();
$$;

create or replace function public.admin_verification_queue()
returns table (id uuid, full_name text, submitted_at timestamptz, waiting_hours integer)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_community_admin() then
    raise exception 'admin required';
  end if;
  return query
    select p.id, p.full_name, ip.submitted_at,
           (extract(epoch from (now() - coalesce(ip.submitted_at, p.created_at))) / 3600)::integer
    from public.profiles p
    left join public.identity_private ip on ip.profile_id = p.id
    where p.verification_status = 'pendente'
    order by coalesce(ip.submitted_at, p.created_at) asc;
end;
$$;
revoke execute on function public.admin_verification_queue() from public, anon;
grant execute on function public.admin_verification_queue() to authenticated;

-- ---------------------------------------------------------------------------
-- 2) Publicações: rascunho enquanto aguarda verificação, validade e renovação
-- ---------------------------------------------------------------------------
create or replace function public.posts_before_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if public.can_act_as_member(new.author_id) then
    new.awaiting_verification := false;
  elsif new.awaiting_verification and not public.is_suspended(new.author_id) then
    new.is_active := false;
  else
    raise exception 'perfil verificado, termos aceitos e conta ativa são necessários';
  end if;
  new.expires_at := now() + make_interval(days => public.app_setting_int('post_ttl_days', 30));
  new.expired_at := null;
  return new;
end;
$$;
revoke execute on function public.posts_before_insert() from public, anon, authenticated;

drop trigger if exists posts_before_insert_trg on public.posts;
create trigger posts_before_insert_trg
  before insert on public.posts
  for each row execute function public.posts_before_insert();

create or replace function public.posts_before_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.is_active and not old.is_active then
    if auth.uid() is not null
       and not public.is_community_admin()
       and not public.can_act_as_member(auth.uid())
    then
      raise exception 'perfil verificado é necessário para ativar a publicação';
    end if;
    new.awaiting_verification := false;
    new.expired_at := null;
    new.expires_at := now() + make_interval(days => public.app_setting_int('post_ttl_days', 30));
  end if;
  return new;
end;
$$;
revoke execute on function public.posts_before_update() from public, anon, authenticated;

drop trigger if exists posts_before_update_trg on public.posts;
create trigger posts_before_update_trg
  before update on public.posts
  for each row execute function public.posts_before_update();

drop policy if exists "posts_insert_own" on public.posts;
create policy "posts_insert_own"
  on public.posts for insert
  with check (
    author_id = auth.uid()
    and terms_accepted = true
    and (
      public.can_act_as_member(auth.uid())
      or (awaiting_verification = true and not public.is_suspended(auth.uid()))
    )
  );

create or replace function public.renew_post(p_post_id uuid)
returns timestamptz
language plpgsql
security definer
set search_path = public
as $$
declare
  v_expires timestamptz;
begin
  if not public.can_act_as_member(auth.uid()) then
    raise exception 'perfil verificado é necessário para renovar';
  end if;
  update public.posts
    set is_active = true,
        expired_at = null,
        expires_at = now() + make_interval(days => public.app_setting_int('post_ttl_days', 30))
    where id = p_post_id and author_id = auth.uid() and not awaiting_verification
    returning expires_at into v_expires;
  if v_expires is null then
    raise exception 'publicação não encontrada';
  end if;
  return v_expires;
end;
$$;
revoke execute on function public.renew_post(uuid) from public, anon;
grant execute on function public.renew_post(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- 3) Garantia de entrega: transições
-- ---------------------------------------------------------------------------
create or replace function public.enforce_connection_transitions()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_system boolean := public.is_system_context();
  v_owner_contact text;
  v_requester_contact text;
begin
  if new.post_id is distinct from old.post_id
     or new.requester_id is distinct from old.requester_id
     or new.owner_id is distinct from old.owner_id
     or new.terms_accepted is distinct from old.terms_accepted
     or new.testacoins_amount is distinct from old.testacoins_amount
     or new.estimated_hours is distinct from old.estimated_hours
     or new.message is distinct from old.message
     or new.scope_summary is distinct from old.scope_summary
  then
    raise exception 'campos imutáveis da conexão';
  end if;

  if old.status = new.status then
    if new.agreed_contact is distinct from old.agreed_contact then
      raise exception 'edição não permitida neste status';
    end if;
    return new;
  end if;

  if old.status = 'pendente' and new.status = 'aceita' then
    if v_uid is distinct from old.owner_id then
      raise exception 'somente o dono do post pode aceitar a conexão';
    end if;
    if not public.can_act_as_member(v_uid) then
      raise exception 'perfil verificado, termos aceitos e conta ativa são necessários';
    end if;
    select contact_channel into v_owner_contact from public.profile_private where profile_id = old.owner_id;
    select contact_channel into v_requester_contact from public.profile_private where profile_id = old.requester_id;
    new.agreed_contact := coalesce(
      nullif(concat_ws(' · ', nullif(trim(v_owner_contact), ''), nullif(trim(v_requester_contact), '')), ''),
      'Canal combinado entre as partes'
    );
    new.accepted_at := now();
    return new;
  end if;

  if old.status = 'pendente' and new.status = 'recusada' then
    if v_uid is distinct from old.owner_id then
      raise exception 'somente o dono do post pode recusar';
    end if;
    new.agreed_contact := null;
    return new;
  end if;

  if old.status = 'pendente' and new.status = 'cancelada' then
    if v_uid is distinct from old.requester_id then
      raise exception 'somente o solicitante pode cancelar';
    end if;
    new.agreed_contact := null;
    return new;
  end if;

  if old.status = 'aceita' and new.status = 'concluida' then
    if not v_system then
      if v_uid is distinct from old.requester_id and v_uid is distinct from old.owner_id then
        raise exception 'somente as partes podem concluir';
      end if;
      if not public.can_act_as_member(v_uid) then
        raise exception 'perfil verificado, termos aceitos e conta ativa são necessários';
      end if;
      if new.requester_confirmed_at is null or new.owner_confirmed_at is null then
        raise exception 'CONFIRMATION_REQUIRED: a troca conclui quando as duas partes confirmam a entrega.';
      end if;
      if old.disputed_at is not null and old.dispute_resolved_at is null then
        raise exception 'troca em contestação: aguarde a moderação';
      end if;
    end if;
    new.agreed_contact := old.agreed_contact;
    new.completed_at := now();
    return new;
  end if;

  if old.status = 'aceita' and new.status = 'cancelada' then
    if not v_system then
      if v_uid is distinct from old.requester_id and v_uid is distinct from old.owner_id then
        raise exception 'somente as partes podem cancelar';
      end if;
      if old.disputed_at is not null and old.dispute_resolved_at is null then
        raise exception 'troca em contestação: aguarde a moderação';
      end if;
      if (v_uid = old.requester_id and old.owner_confirmed_at is not null)
         or (v_uid = old.owner_id and old.requester_confirmed_at is not null)
      then
        raise exception 'A outra parte já confirmou a entrega. Se algo deu errado, use Contestar.';
      end if;
    end if;
    new.agreed_contact := null;
    return new;
  end if;

  raise exception 'transição de status não permitida: % -> %', old.status, new.status;
end;
$$;

create or replace function public.confirm_connection(p_connection_id uuid)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  c public.connections%rowtype;
begin
  select * into c from public.connections where id = p_connection_id for update;
  if not found or v_uid is null or v_uid not in (c.requester_id, c.owner_id) then
    raise exception 'conexão não encontrada';
  end if;
  if c.status <> 'aceita' then
    raise exception 'só trocas em andamento podem ser confirmadas';
  end if;
  if c.disputed_at is not null and c.dispute_resolved_at is null then
    raise exception 'troca em contestação: aguarde a moderação';
  end if;
  if not public.can_act_as_member(v_uid) then
    raise exception 'perfil verificado, termos aceitos e conta ativa são necessários';
  end if;

  update public.connections
    set requester_confirmed_at = case when v_uid = requester_id then coalesce(requester_confirmed_at, now()) else requester_confirmed_at end,
        owner_confirmed_at = case when v_uid = owner_id then coalesce(owner_confirmed_at, now()) else owner_confirmed_at end,
        confirm_requested_at = coalesce(confirm_requested_at, now())
    where id = p_connection_id
    returning * into c;

  if c.requester_confirmed_at is not null and c.owner_confirmed_at is not null then
    update public.connections set status = 'concluida' where id = p_connection_id;
    return 'concluida';
  end if;
  return 'aguardando';
end;
$$;
revoke execute on function public.confirm_connection(uuid) from public, anon;
grant execute on function public.confirm_connection(uuid) to authenticated;

create or replace function public.dispute_connection(p_connection_id uuid, p_reason text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  c public.connections%rowtype;
begin
  select * into c from public.connections where id = p_connection_id for update;
  if not found or v_uid is null or v_uid not in (c.requester_id, c.owner_id) then
    raise exception 'conexão não encontrada';
  end if;
  if c.status <> 'aceita' then
    raise exception 'só trocas em andamento podem ser contestadas';
  end if;
  if c.disputed_at is not null and c.dispute_resolved_at is null then
    raise exception 'esta troca já está em contestação';
  end if;
  if p_reason is null or char_length(trim(p_reason)) < 10 then
    raise exception 'descreva o problema (mínimo 10 caracteres)';
  end if;
  update public.connections
    set disputed_at = now(),
        disputed_by = v_uid,
        dispute_reason = left(trim(p_reason), 1000),
        dispute_resolved_at = null,
        dispute_resolution = null
    where id = p_connection_id;
end;
$$;
revoke execute on function public.dispute_connection(uuid, text) from public, anon;
grant execute on function public.dispute_connection(uuid, text) to authenticated;

create or replace function public.admin_open_disputes()
returns table (
  id uuid, post_title text, requester_id uuid, requester_name text, owner_id uuid, owner_name text,
  testacoins_amount integer, disputed_at timestamptz, disputed_by uuid, dispute_reason text,
  requester_confirmed_at timestamptz, owner_confirmed_at timestamptz
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_community_admin() then
    raise exception 'admin required';
  end if;
  return query
    select c.id, p.title, c.requester_id, rq.full_name, c.owner_id, ow.full_name,
           c.testacoins_amount, c.disputed_at, c.disputed_by, c.dispute_reason,
           c.requester_confirmed_at, c.owner_confirmed_at
    from public.connections c
    join public.posts p on p.id = c.post_id
    join public.profiles rq on rq.id = c.requester_id
    join public.profiles ow on ow.id = c.owner_id
    where c.status = 'aceita' and c.disputed_at is not null and c.dispute_resolved_at is null
    order by c.disputed_at asc;
end;
$$;
revoke execute on function public.admin_open_disputes() from public, anon;
grant execute on function public.admin_open_disputes() to authenticated;

create or replace function public.admin_resolve_dispute(
  p_connection_id uuid,
  p_outcome text,
  p_reason text,
  p_no_show uuid default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  c public.connections%rowtype;
begin
  if not public.is_community_admin() then
    raise exception 'admin required';
  end if;
  if p_reason is null or char_length(trim(p_reason)) < 8 then
    raise exception 'reason required';
  end if;
  if p_outcome not in ('concluir', 'devolver') then
    raise exception 'resultado inválido';
  end if;
  select * into c from public.connections where id = p_connection_id for update;
  if not found or c.status <> 'aceita' or c.disputed_at is null or c.dispute_resolved_at is not null then
    raise exception 'contestação não encontrada';
  end if;
  if auth.uid() in (c.requester_id, c.owner_id) then
    raise exception 'admin não decide contestação da própria troca';
  end if;
  if p_no_show is not null and p_no_show not in (c.requester_id, c.owner_id) then
    raise exception 'no-show deve ser de uma das partes';
  end if;

  perform set_config('metesta.system', 'on', true);
  update public.connections
    set dispute_resolved_at = now(),
        dispute_resolution = p_outcome,
        status = case when p_outcome = 'concluir' then 'concluida'::public.connection_status
                      else 'cancelada'::public.connection_status end
    where id = p_connection_id;
  perform set_config('metesta.system', 'off', true);

  if p_no_show is not null then
    update public.profiles set no_show_count = no_show_count + 1 where id = p_no_show;
  end if;

  insert into public.audit_log (actor_id, action, target_type, target_id, reason)
  values (auth.uid(), 'resolve_dispute:' || p_outcome || case when p_no_show is not null then ':no_show' else '' end,
          'connection', p_connection_id::text, trim(p_reason));
end;
$$;
revoke execute on function public.admin_resolve_dispute(uuid, text, text, uuid) from public, anon;
grant execute on function public.admin_resolve_dispute(uuid, text, text, uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- 5) Liquidação: teto de saldo → Fundo Comunitário; bônus da 1ª troca
-- ---------------------------------------------------------------------------
create or replace function public.grant_first_exchange_bonus(p_profile uuid, p_connection uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_bonus integer := public.app_setting_int('first_exchange_bonus', 0);
  v_cap integer := public.app_setting_int('balance_cap', 0);
  v_balance integer;
  v_fund integer;
  v_new integer;
begin
  if v_bonus <= 0 then return; end if;
  select testacoins_balance into v_balance from public.profiles
    where id = p_profile and first_exchange_bonus_at is null for update;
  if v_balance is null then return; end if;
  if v_cap > 0 then
    v_bonus := least(v_bonus, greatest(0, v_cap - v_balance));
  end if;
  update public.profiles
    set first_exchange_bonus_at = now(),
        testacoins_balance = testacoins_balance + v_bonus,
        updated_at = now()
    where id = p_profile
    returning testacoins_balance into v_new;
  if v_bonus = 0 then return; end if;

  select balance into v_fund from public.community_fund where id for update;
  if v_fund >= v_bonus then
    perform public.fund_move(-v_bonus, 'Bônus da 1ª troca', p_profile, p_connection);
  end if;
  insert into public.testacoin_ledger (profile_id, connection_id, entry_type, amount, balance_after, description)
  values (p_profile, p_connection, 'ajuste', v_bonus, v_new,
          'Bônus da 1ª troca concluída' || case when v_fund >= v_bonus then ' · patrocinado pelo Fundo Comunitário' else '' end);
end;
$$;
revoke execute on function public.grant_first_exchange_bonus(uuid, uuid) from public, anon, authenticated;

create or replace function public.connections_after_status_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_post public.posts%rowtype;
  v_payer uuid;
  v_payee uuid;
  v_amount integer := coalesce(new.testacoins_amount, 0);
  v_payer_bal integer;
  v_payee_bal integer;
  v_cap integer;
  v_overflow integer := 0;
  v_credit integer;
begin
  if new.status = old.status then
    return new;
  end if;

  select * into v_post from public.posts where id = new.post_id;
  if v_post.post_type = 'oferta' then
    v_payer := new.requester_id; v_payee := new.owner_id;
  else
    v_payer := new.owner_id; v_payee := new.requester_id;
  end if;

  if old.status = 'pendente' and new.status = 'aceita' then
    if v_amount > 0 then
      perform 1 from public.profiles where id = v_payer for update;
      if public.available_testacoins(v_payer) < v_amount then
        raise exception 'Saldo insuficiente de Testacoins para aceitar (disponível % < %).',
          public.available_testacoins(v_payer), v_amount;
      end if;
      insert into public.testacoin_holds (connection_id, payer_id, amount)
      values (new.id, v_payer, v_amount);
    end if;

  elsif old.status = 'aceita' and new.status = 'cancelada' then
    update public.testacoin_holds
      set status = 'released', released_at = now()
      where connection_id = new.id and status = 'held';

  elsif old.status = 'aceita' and new.status = 'concluida' then
    if v_amount > 0 then
      perform 1 from public.profiles where id in (v_payer, v_payee) order by id for update;

      if not exists (
        select 1 from public.testacoin_holds where connection_id = new.id and status = 'held'
      ) then
        raise exception 'reserva de Testacoins não encontrada para esta troca';
      end if;

      select testacoins_balance into v_payer_bal from public.profiles where id = v_payer;
      select testacoins_balance into v_payee_bal from public.profiles where id = v_payee;
      if v_payer_bal < v_amount then
        raise exception 'Saldo insuficiente de Testacoins para concluir a troca (% < %).', v_payer_bal, v_amount;
      end if;

      v_cap := public.app_setting_int('balance_cap', 0);
      if v_cap > 0 then
        v_overflow := least(v_amount, greatest(0, v_payee_bal + v_amount - v_cap));
      end if;
      v_credit := v_amount - v_overflow;

      update public.profiles set testacoins_balance = v_payer_bal - v_amount, updated_at = now() where id = v_payer;
      update public.profiles set testacoins_balance = v_payee_bal + v_credit, updated_at = now() where id = v_payee;

      insert into public.testacoin_ledger (profile_id, connection_id, entry_type, amount, balance_after, description)
      values (v_payer, new.id, 'debito', v_amount, v_payer_bal - v_amount,
              'Débito do acordo concluído · ' || v_amount || ' TC · ' || v_post.title);
      if v_credit > 0 then
        insert into public.testacoin_ledger (profile_id, connection_id, entry_type, amount, balance_after, description)
        values (v_payee, new.id, 'credito', v_credit, v_payee_bal + v_credit,
                'Crédito do acordo concluído · ' || v_credit || ' TC · ' || v_post.title
                || case when v_overflow > 0 then ' · ' || v_overflow || ' TC acima do teto foram para o Fundo Comunitário' else '' end);
      end if;
      if v_overflow > 0 then
        perform public.fund_move(v_overflow, 'Excedente do teto de saldo', v_payee, new.id);
      end if;

      update public.testacoin_holds set status = 'settled', released_at = now() where connection_id = new.id;
    end if;

    perform public.grant_first_exchange_bonus(new.requester_id, new.id);
    perform public.grant_first_exchange_bonus(new.owner_id, new.id);
  end if;

  return new;
end;
$$;

create or replace function public.donate_to_fund(p_amount integer)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_new integer;
begin
  if v_uid is null or not public.can_act_as_member(v_uid) then
    raise exception 'perfil verificado é necessário para doar';
  end if;
  if p_amount is null or p_amount <= 0 then
    raise exception 'valor inválido';
  end if;
  perform 1 from public.profiles where id = v_uid for update;
  if public.available_testacoins(v_uid) < p_amount then
    raise exception 'Saldo disponível insuficiente.';
  end if;
  update public.profiles
    set testacoins_balance = testacoins_balance - p_amount, updated_at = now()
    where id = v_uid
    returning testacoins_balance into v_new;
  insert into public.testacoin_ledger (profile_id, entry_type, amount, balance_after, description)
  values (v_uid, 'debito', p_amount, v_new, 'Doação ao Fundo Comunitário');
  perform public.fund_move(p_amount, 'Doação', v_uid, null);
  return v_new;
end;
$$;
revoke execute on function public.donate_to_fund(integer) from public, anon;
grant execute on function public.donate_to_fund(integer) to authenticated;

create or replace function public.community_stats()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'circulating', (select coalesce(sum(testacoins_balance), 0) from public.profiles where suspended_at is null),
    'held', (select coalesce(sum(amount), 0) from public.testacoin_holds where status = 'held'),
    'fund_balance', (select balance from public.community_fund where id),
    'balance_cap', public.app_setting_int('balance_cap', 0),
    'first_exchange_bonus', public.app_setting_int('first_exchange_bonus', 0),
    'completed_exchanges', (select count(*) from public.connections where status = 'concluida'),
    'verified_members', (select count(*) from public.profiles where verification_status = 'verificado' and suspended_at is null),
    'active_posts', (select count(*) from public.posts where is_active),
    'top_contributors', coalesce((
      select jsonb_agg(t order by t.exchanges desc, t.full_name)
      from (
        select p.id, p.full_name, count(*)::integer as exchanges
        from public.connections c
        join public.profiles p on p.id in (c.requester_id, c.owner_id)
        where c.status = 'concluida'
          and c.completed_at > now() - interval '90 days'
          and p.suspended_at is null
        group by p.id, p.full_name
        order by count(*) desc, p.full_name
        limit 5
      ) t
    ), '[]'::jsonb)
  );
$$;
revoke execute on function public.community_stats() from public;
grant execute on function public.community_stats() to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 4) Prova de Execução pública (só trocas concluídas; sem contato nem dados privados)
-- ---------------------------------------------------------------------------
create or replace function public.public_proof(p_connection_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'id', c.id,
    'title', p.title,
    'category', p.category,
    'scope', c.scope_summary,
    'testacoins', c.testacoins_amount,
    'completed_at', c.completed_at,
    'provider', jsonb_build_object(
      'id', pv.id, 'full_name', pv.full_name, 'verified', pv.verification_status = 'verificado',
      'reputation_avg', pv.reputation_avg, 'reputation_count', pv.reputation_count
    ),
    'client_name', cl.full_name,
    'review', (
      select jsonb_build_object('rating', r.rating, 'comment', r.comment,
                                'open_to_hire', r.interest_in_job_or_partnership)
      from public.reviews r
      where r.connection_id = c.id and r.reviewee_id = pv.id and not coalesce(r.is_hidden, false)
      limit 1
    )
  )
  from public.connections c
  join public.posts p on p.id = c.post_id
  join public.profiles pv on pv.id = case when p.post_type = 'oferta' then c.owner_id else c.requester_id end
  join public.profiles cl on cl.id = case when p.post_type = 'oferta' then c.requester_id else c.owner_id end
  where c.id = p_connection_id
    and c.status = 'concluida'
    and pv.suspended_at is null;
$$;
revoke execute on function public.public_proof(uuid) from public;
grant execute on function public.public_proof(uuid) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Verificação: motivo para o membro e publicação automática dos rascunhos
-- ---------------------------------------------------------------------------
create or replace function public.admin_moderate(
  p_action text,
  p_target_type text,
  p_target_id text,
  p_reason text,
  p_value text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_target uuid;
  v_welcome integer;
  v_new_balance integer;
  v_already timestamptz;
begin
  if not public.is_community_admin() then
    raise exception 'admin required';
  end if;
  if p_reason is null or char_length(trim(p_reason)) < 8 then
    raise exception 'reason required';
  end if;
  if p_target_id = auth.uid()::text and p_action in ('suspend', 'reactivate', 'set_role', 'set_verification') then
    raise exception 'admin cannot apply this action to self';
  end if;

  v_target := p_target_id::uuid;

  if p_action = 'suspend' then
    update public.profiles
      set suspended_at = now(), suspension_reason = trim(p_reason)
      where id = v_target and id <> auth.uid();
  elsif p_action = 'reactivate' then
    update public.profiles
      set suspended_at = null, suspension_reason = null
      where id = v_target and id <> auth.uid();
  elsif p_action = 'set_role' then
    if p_value not in ('member', 'admin') then
      raise exception 'invalid role';
    end if;
    update public.profiles
      set account_role = p_value
      where id = v_target and id <> auth.uid();
  elsif p_action = 'set_verification' then
    if p_value not in ('verificado', 'rejeitado') then
      raise exception 'invalid verification status';
    end if;
    select welcome_credited_at into v_already from public.profiles where id = v_target for update;
    update public.profiles
      set verification_status = p_value::public.verification_status,
          verification_reason = case when p_value = 'rejeitado' then trim(p_reason) else null end,
          verification_updated_at = now()
      where id = v_target and id <> auth.uid();
    if p_value = 'verificado' then
      update public.posts set is_active = true
        where author_id = v_target and awaiting_verification;
    end if;
    v_welcome := public.app_setting_int('welcome_testacoins', 0);
    if p_value = 'verificado' and v_already is null and v_welcome > 0 then
      update public.profiles
        set testacoins_balance = testacoins_balance + v_welcome,
            welcome_credited_at = now(),
            updated_at = now()
        where id = v_target and id <> auth.uid()
        returning testacoins_balance into v_new_balance;
      if v_new_balance is not null then
        insert into public.testacoin_ledger (profile_id, entry_type, amount, balance_after, description)
        values (v_target, 'ajuste', v_welcome, v_new_balance, 'Crédito de boas-vindas · perfil verificado');
      end if;
    end if;
  elsif p_action = 'hide_post' then
    update public.posts set is_active = false where id = v_target;
  elsif p_action = 'restore_post' then
    update public.posts set is_active = true where id = v_target;
  elsif p_action = 'hide_review' then
    update public.reviews set is_hidden = true where id = v_target;
  elsif p_action = 'resolve_report' then
    update public.moderation_reports
      set status = 'resolvida', resolved_at = now(), resolved_by = auth.uid()
      where id = v_target;
  else
    raise exception 'unknown admin action';
  end if;

  insert into public.audit_log (actor_id, action, target_type, target_id, reason)
  values (auth.uid(), p_action, p_target_type, p_target_id, trim(p_reason));
end;
$$;

-- ---------------------------------------------------------------------------
-- Rotina diária (cron Vercel → service role): expira anúncios e libera trocas confirmadas
-- ---------------------------------------------------------------------------
create or replace function public.run_daily_maintenance()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_expired integer;
  v_released integer;
begin
  update public.posts
    set is_active = false, expired_at = now()
    where is_active and expires_at < now();
  get diagnostics v_expired = row_count;

  perform set_config('metesta.system', 'on', true);
  update public.connections
    set status = 'concluida',
        auto_released_at = now(),
        requester_confirmed_at = coalesce(requester_confirmed_at, now()),
        owner_confirmed_at = coalesce(owner_confirmed_at, now())
    where status = 'aceita'
      and disputed_at is null
      and (requester_confirmed_at is not null or owner_confirmed_at is not null)
      and confirm_requested_at < now() - make_interval(days => public.app_setting_int('auto_release_days', 7));
  get diagnostics v_released = row_count;
  perform set_config('metesta.system', 'off', true);

  return jsonb_build_object('expired_posts', v_expired, 'auto_released', v_released);
end;
$$;
revoke execute on function public.run_daily_maintenance() from public, anon, authenticated;
grant execute on function public.run_daily_maintenance() to service_role;

-- View lida pelo app: colunas novas no fim (create or replace view só permite acrescentar).
create or replace view public.connections_safe
with (security_invoker = true)
as
select
  c.id,
  c.post_id,
  c.requester_id,
  c.owner_id,
  c.status,
  c.message,
  c.scope_summary,
  case
    when c.status in ('aceita', 'concluida')
         and (auth.uid() = c.requester_id or auth.uid() = c.owner_id)
    then c.agreed_contact
    else null
  end as agreed_contact,
  c.terms_accepted,
  c.created_at,
  c.updated_at,
  c.accepted_at,
  c.completed_at,
  c.testacoins_amount,
  c.estimated_hours,
  c.requester_confirmed_at,
  c.owner_confirmed_at,
  c.confirm_requested_at,
  c.disputed_at,
  c.disputed_by,
  c.dispute_reason,
  c.dispute_resolved_at,
  c.dispute_resolution,
  c.auto_released_at
from public.connections c;
grant select on public.connections_safe to authenticated;
