-- Me Testa — 009_hardening_and_helpers.sql
-- Correções de segurança/lógica encontradas ao auditar o banco de produção.
-- NÃO altera lista_espera. Idempotente. Aplicar ANTES de 010 e 011.

create or replace function public.is_suspended(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles p where p.id = p_user_id and p.suspended_at is not null
  );
$$;

create or replace function public.can_act_as_member(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = p_user_id
      and p.suspended_at is null
      and p.terms_accepted_at is not null
      and p.verification_status = 'verificado'
  );
$$;

create or replace function public.has_active_offer_with_tc(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.posts p
    where p.author_id = p_user_id
      and p.is_active = true
      and p.post_type = 'oferta'
      and p.testacoins_amount > 0
  );
$$;

alter function public.count_completed_deliveries(uuid) set search_path = public;
alter function public.set_updated_at() set search_path = public;

alter table public.profiles
  add column if not exists welcome_credited_at timestamptz;

create or replace function public.prevent_profile_privilege_escalation()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if current_user not in ('anon', 'authenticated') then
    return new;
  end if;
  if new.account_role is distinct from old.account_role
     or new.suspended_at is distinct from old.suspended_at
     or new.suspension_reason is distinct from old.suspension_reason
     or new.testacoins_balance is distinct from old.testacoins_balance
     or new.reputation_avg is distinct from old.reputation_avg
     or new.reputation_count is distinct from old.reputation_count
     or new.welcome_credited_at is distinct from old.welcome_credited_at
     or new.id is distinct from old.id
     or (
       new.verification_status is distinct from old.verification_status
       and new.verification_status in ('verificado', 'rejeitado')
     )
  then
    raise exception 'privilege escalation blocked';
  end if;
  return new;
end;
$$;

create or replace function public.refresh_reputation()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  target uuid := coalesce(new.reviewee_id, old.reviewee_id);
begin
  update public.profiles p
  set
    reputation_avg = coalesce((
      select round(avg(r.rating)::numeric, 2)
      from public.reviews r where r.reviewee_id = target and not r.is_hidden
    ), 0),
    reputation_count = coalesce((
      select count(*)::integer
      from public.reviews r where r.reviewee_id = target and not r.is_hidden
    ), 0)
  where p.id = target;
  return coalesce(new, old);
end;
$$;

alter table public.posts
  drop constraint if exists posts_title_len,
  drop constraint if exists posts_description_len,
  add constraint posts_title_len check (char_length(title) <= 140),
  add constraint posts_description_len check (char_length(description) <= 4000);

alter table public.reviews
  drop constraint if exists reviews_comment_len,
  add constraint reviews_comment_len check (char_length(comment) <= 1000);

alter table public.connections
  drop constraint if exists connections_message_len,
  drop constraint if exists connections_scope_len,
  add constraint connections_message_len check (char_length(message) <= 1000),
  add constraint connections_scope_len check (char_length(scope_summary) <= 300);

drop policy if exists "profiles_insert_own" on public.profiles;
