-- Me Testa MVP — 006_access_control.sql
-- Papéis (member/admin), denúncias, log de moderação e trava de escalonamento.
-- NÃO altera lista_espera. Execute manualmente após 001–005.
-- A conta é única: Contratante e Contratado são o contexto da troca, não roles de conta.

-- ---------------------------------------------------------------------------
-- Perfil: papel de conta e suspensão
-- ---------------------------------------------------------------------------
alter table public.profiles
  add column if not exists account_role text not null default 'member'
    check (account_role in ('member', 'admin')),
  add column if not exists suspended_at timestamptz,
  add column if not exists suspension_reason text;

comment on column public.profiles.account_role is
  'member (pessoa real, dual-role por troca) ou admin (moderação). Nunca elevável pelo próprio update.';
comment on column public.profiles.suspended_at is
  'Preenchido pela moderação. Conta suspensa não publica, não propõe e não conclui.';

alter table public.reviews
  add column if not exists is_hidden boolean not null default false;

-- ---------------------------------------------------------------------------
-- Impede que o próprio usuário altere papel, suspensão, saldo, reputação
-- ou se marque como verificado.
-- ---------------------------------------------------------------------------
create or replace function public.prevent_profile_privilege_escalation()
returns trigger
language plpgsql
as $$
begin
  if auth.uid() is not distinct from new.id then
    if new.account_role is distinct from old.account_role
       or new.suspended_at is distinct from old.suspended_at
       or new.suspension_reason is distinct from old.suspension_reason
       or new.testacoins_balance is distinct from old.testacoins_balance
       or new.reputation_avg is distinct from old.reputation_avg
       or new.reputation_count is distinct from old.reputation_count
       or (
         new.verification_status is distinct from old.verification_status
         and new.verification_status in ('verificado', 'rejeitado')
       )
    then
      raise exception 'privilege escalation blocked';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_block_privilege_escalation on public.profiles;
create trigger profiles_block_privilege_escalation
  before update on public.profiles
  for each row execute function public.prevent_profile_privilege_escalation();

create or replace function public.is_community_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and account_role = 'admin'
      and suspended_at is null
  );
$$;

revoke all on function public.is_community_admin() from public;
grant execute on function public.is_community_admin() to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Denúncias e log (o cliente não insere log direto)
-- ---------------------------------------------------------------------------
create table if not exists public.moderation_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  target_type text not null check (target_type in ('post', 'review', 'profile')),
  target_id uuid not null,
  reason text not null check (char_length(trim(reason)) >= 8),
  status text not null default 'aberta' check (status in ('aberta', 'resolvida')),
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  resolved_by uuid references public.profiles (id)
);

create table if not exists public.audit_log (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid not null references public.profiles (id),
  action text not null,
  target_type text not null,
  target_id text not null,
  reason text not null check (char_length(trim(reason)) >= 8),
  created_at timestamptz not null default now()
);

alter table public.moderation_reports enable row level security;
alter table public.audit_log enable row level security;

drop policy if exists "reports_insert_own" on public.moderation_reports;
create policy "reports_insert_own"
  on public.moderation_reports for insert
  to authenticated
  with check (reporter_id = auth.uid() and status = 'aberta');

drop policy if exists "reports_select_own_or_admin" on public.moderation_reports;
create policy "reports_select_own_or_admin"
  on public.moderation_reports for select
  to authenticated
  using (reporter_id = auth.uid() or public.is_community_admin());

drop policy if exists "audit_select_admin" on public.audit_log;
create policy "audit_select_admin"
  on public.audit_log for select
  to authenticated
  using (public.is_community_admin());

-- Sem policy de insert/update/delete no audit_log: só a função abaixo grava.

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
    update public.profiles
      set verification_status = p_value
      where id = v_target and id <> auth.uid();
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

revoke all on function public.admin_moderate(text, text, text, text, text) from public;
grant execute on function public.admin_moderate(text, text, text, text, text) to authenticated;

-- Admin lê conexões para auditoria. Contato continua mascarado na view connections_safe.
drop policy if exists "connections_select_admin" on public.connections;
create policy "connections_select_admin"
  on public.connections for select
  to authenticated
  using (public.is_community_admin());

drop policy if exists "posts_update_admin_visibility" on public.posts;
create policy "posts_update_admin_visibility"
  on public.posts for update
  to authenticated
  using (public.is_community_admin())
  with check (public.is_community_admin());

drop policy if exists "reviews_update_admin_hide" on public.reviews;
create policy "reviews_update_admin_hide"
  on public.reviews for update
  to authenticated
  using (public.is_community_admin())
  with check (public.is_community_admin());

-- Avaliações ocultas saem da leitura pública.
drop policy if exists "reviews_select_public" on public.reviews;
create policy "reviews_select_public"
  on public.reviews for select
  using (
    is_hidden = false
    or reviewer_id = auth.uid()
    or reviewee_id = auth.uid()
    or public.is_community_admin()
  );
