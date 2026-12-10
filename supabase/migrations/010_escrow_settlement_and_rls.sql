-- Me Testa — 010_escrow_settlement_and_rls.sql
create table if not exists public.app_settings (
  key text primary key,
  value text not null,
  updated_at timestamptz not null default now()
);
alter table public.app_settings enable row level security;

insert into public.app_settings (key, value)
values ('welcome_testacoins', '20')
on conflict (key) do nothing;

create or replace function public.app_setting_int(p_key text, p_default integer)
returns integer
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select nullif(trim(value), '')::integer from public.app_settings where key = p_key),
    p_default
  );
$$;

create table if not exists public.testacoin_holds (
  connection_id uuid primary key references public.connections (id) on delete cascade,
  payer_id uuid not null references public.profiles (id) on delete cascade,
  amount integer not null check (amount > 0),
  status text not null default 'held' check (status in ('held', 'settled', 'released')),
  created_at timestamptz not null default now(),
  released_at timestamptz
);
create index if not exists testacoin_holds_payer_idx on public.testacoin_holds (payer_id, status);
alter table public.testacoin_holds enable row level security;

drop policy if exists testacoin_holds_select_own on public.testacoin_holds;
create policy testacoin_holds_select_own
  on public.testacoin_holds for select
  using (auth.uid() = payer_id);

create or replace function public.available_testacoins(p_user_id uuid)
returns integer
language sql
stable
security definer
set search_path = public
as $$
  select p.testacoins_balance - coalesce((
    select sum(h.amount)::integer from public.testacoin_holds h
    where h.payer_id = p.id and h.status = 'held'
  ), 0)
  from public.profiles p
  where p.id = p_user_id;
$$;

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
    'contact_channel', pp.contact_channel
  )
  from public.profiles p
  left join public.profile_private pp on pp.profile_id = p.id
  where p.id = auth.uid();
$$;

drop trigger if exists trg_connections_reciprocity on public.connections;
drop function if exists public.enforce_reciprocity_on_connection();
drop function if exists public.can_request_consuming_agreement(uuid);

create or replace function public.connections_before_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_post public.posts%rowtype;
begin
  select * into v_post from public.posts where id = new.post_id;
  if not found or not v_post.is_active or public.is_suspended(v_post.author_id) then
    raise exception 'publicação indisponível';
  end if;
  if v_post.author_id = new.requester_id then
    raise exception 'você não pode conectar no próprio post';
  end if;

  new.owner_id := v_post.author_id;
  new.status := 'pendente';
  new.agreed_contact := null;
  new.accepted_at := null;
  new.completed_at := null;
  new.testacoins_amount := greatest(coalesce(new.testacoins_amount, 0), 0);

  if not public.has_active_offer_with_tc(new.requester_id) then
    raise exception 'RECIPROCITY_REQUIRED: cadastre ao menos um serviço disponível (oferta ativa com Testacoins) antes de propor uma troca.';
  end if;

  if v_post.post_type = 'oferta'
     and new.testacoins_amount > 0
     and public.available_testacoins(new.requester_id) < new.testacoins_amount
  then
    raise exception 'Saldo insuficiente de Testacoins (disponível % < %).',
      public.available_testacoins(new.requester_id), new.testacoins_amount;
  end if;

  return new;
end;
$$;

drop trigger if exists connections_before_insert_guard on public.connections;
create trigger connections_before_insert_guard
  before insert on public.connections
  for each row execute function public.connections_before_insert();

create or replace function public.enforce_connection_transitions()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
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
    if v_uid is distinct from old.requester_id and v_uid is distinct from old.owner_id then
      raise exception 'somente as partes podem concluir';
    end if;
    if not public.can_act_as_member(v_uid) then
      raise exception 'perfil verificado, termos aceitos e conta ativa são necessários';
    end if;
    new.agreed_contact := old.agreed_contact;
    new.completed_at := now();
    return new;
  end if;

  if old.status = 'aceita' and new.status = 'cancelada' then
    if v_uid is distinct from old.requester_id and v_uid is distinct from old.owner_id then
      raise exception 'somente as partes podem cancelar';
    end if;
    new.agreed_contact := null;
    return new;
  end if;

  raise exception 'transição de status não permitida: % -> %', old.status, new.status;
end;
$$;

drop trigger if exists trg_settle_testacoins on public.connections;
drop function if exists public.settle_testacoins_on_complete();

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

  elsif old.status = 'aceita' and new.status = 'concluida' and v_amount > 0 then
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

    update public.profiles set testacoins_balance = v_payer_bal - v_amount, updated_at = now() where id = v_payer;
    update public.profiles set testacoins_balance = v_payee_bal + v_amount, updated_at = now() where id = v_payee;

    insert into public.testacoin_ledger (profile_id, connection_id, entry_type, amount, balance_after, description)
    values
      (v_payer, new.id, 'debito', v_amount, v_payer_bal - v_amount,
       'Débito do acordo concluído · ' || v_amount || ' TC · ' || v_post.title),
      (v_payee, new.id, 'credito', v_amount, v_payee_bal + v_amount,
       'Crédito do acordo concluído · ' || v_amount || ' TC · ' || v_post.title);

    update public.testacoin_holds set status = 'settled', released_at = now() where connection_id = new.id;
  end if;

  return new;
end;
$$;

drop trigger if exists connections_after_status_change_trg on public.connections;
create trigger connections_after_status_change_trg
  after update of status on public.connections
  for each row execute function public.connections_after_status_change();

alter table public.connections drop constraint if exists connections_unique_interest;
drop index if exists public.connections_unique_interest;
create unique index if not exists connections_unique_open_interest
  on public.connections (post_id, requester_id)
  where status <> 'cancelada';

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
      set verification_status = p_value::public.verification_status
      where id = v_target and id <> auth.uid();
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

drop policy if exists "posts_select_active_or_own" on public.posts;
create policy "posts_select_visible"
  on public.posts for select
  using (
    (is_active = true and not public.is_suspended(author_id))
    or author_id = auth.uid()
    or public.is_community_admin()
  );

drop policy if exists "posts_insert_own" on public.posts;
create policy "posts_insert_own"
  on public.posts for insert
  with check (
    author_id = auth.uid()
    and terms_accepted = true
    and public.can_act_as_member(auth.uid())
  );

drop policy if exists "posts_update_own" on public.posts;
create policy "posts_update_own"
  on public.posts for update
  using (author_id = auth.uid() and not public.is_suspended(auth.uid()))
  with check (author_id = auth.uid());

drop policy if exists "posts_delete_own" on public.posts;

drop policy if exists "connections_insert_requester" on public.connections;
create policy "connections_insert_requester"
  on public.connections for insert
  with check (
    auth.uid() = requester_id
    and status = 'pendente'
    and agreed_contact is null
    and terms_accepted = true
    and public.can_act_as_member(auth.uid())
  );

drop policy if exists "connections_parties_cancel_accepted" on public.connections;
create policy "connections_parties_cancel_accepted"
  on public.connections for update
  using (status = 'aceita' and (auth.uid() = requester_id or auth.uid() = owner_id))
  with check (status = 'cancelada' and (auth.uid() = requester_id or auth.uid() = owner_id));

drop policy if exists "reviews_insert_participant" on public.reviews;
create policy "reviews_insert_participant"
  on public.reviews for insert
  with check (
    auth.uid() = reviewer_id
    and public.can_act_as_member(auth.uid())
    and exists (
      select 1 from public.connections c
      where c.id = reviews.connection_id
        and c.status = 'concluida'
        and (c.requester_id = auth.uid() or c.owner_id = auth.uid())
        and (c.requester_id = reviews.reviewee_id or c.owner_id = reviews.reviewee_id)
        and c.requester_id <> c.owner_id
    )
  );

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
  c.estimated_hours
from public.connections c;
