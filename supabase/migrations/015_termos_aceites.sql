-- 015 — Aceite dos termos com trilha de auditoria
-- Cada aceite vira uma linha imutável (só inclusão). Quem grava é o servidor
-- (/api/termos, service role) via registrar_aceite_termos(); o usuário não
-- consegue mais editar profiles.terms_accepted_at pelo app.

create table if not exists public.termos_aceites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete restrict,
  versao text not null,
  aceito_em timestamptz not null default now(),
  ip text,
  user_agent text
);

create index if not exists termos_aceites_user_idx
  on public.termos_aceites (user_id, aceito_em desc);

alter table public.termos_aceites enable row level security;

drop policy if exists termos_aceites_select_own on public.termos_aceites;
create policy termos_aceites_select_own on public.termos_aceites
  for select to authenticated using (user_id = auth.uid());

revoke all on public.termos_aceites from anon, authenticated;
grant select on public.termos_aceites to authenticated;

-- Imutável: nem update nem delete, para ninguém (inclusive service role).
create or replace function public.termos_aceites_imutavel()
returns trigger
language plpgsql
as $$
begin
  raise exception 'termos_aceites é somente inclusão';
end;
$$;

drop trigger if exists termos_aceites_no_update on public.termos_aceites;
create trigger termos_aceites_no_update
  before update or delete on public.termos_aceites
  for each row execute function public.termos_aceites_imutavel();

-- Grava o aceite e marca o perfil com o horário do servidor.
create or replace function public.registrar_aceite_termos(
  p_user_id uuid,
  p_versao text,
  p_ip text default null,
  p_user_agent text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.termos_aceites (user_id, versao, ip, user_agent)
  values (p_user_id, p_versao, p_ip, left(p_user_agent, 500));

  update public.profiles set terms_accepted_at = now() where id = p_user_id;
end;
$$;

revoke execute on function public.registrar_aceite_termos(uuid, text, text, text) from public, anon, authenticated;
grant execute on function public.registrar_aceite_termos(uuid, text, text, text) to service_role;

-- O app não grava mais terms_accepted_at direto.
revoke update (terms_accepted_at) on public.profiles from authenticated;

-- Aceites antigos não têm trilha: todos aceitam de novo uma vez.
update public.profiles set terms_accepted_at = null where terms_accepted_at is not null;
