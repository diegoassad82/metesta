-- Me Testa MVP v1 — 001_init_metesta_mvp.sql
-- Schema: profiles, profile_private, posts, connections, reviews (+ RLS)
-- Compatível com lista_espera existente — NÃO dropa nem altera dados dela.
-- Execute manualmente no SQL Editor do Supabase quando estiver pronto (não rodar automaticamente).

-- Extensões
create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- ENUMS
-- ---------------------------------------------------------------------------
do $$ begin
  create type public.acting_type as enum ('oferecer', 'procurar', 'ambos');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.verification_status as enum ('nao_enviado', 'pendente', 'verificado', 'rejeitado');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.post_type as enum ('oferta', 'busca');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.format_type as enum ('remoto', 'presencial', 'hibrido');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.connection_status as enum ('pendente', 'aceita', 'concluida', 'recusada', 'cancelada');
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------------------
-- PROFILES (1:1 auth.users)
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  city text,
  state_uf char(2),
  bio text,
  acting_type public.acting_type not null default 'ambos',
  verification_status public.verification_status not null default 'nao_enviado',
  reputation_avg numeric(3,2) not null default 0,
  reputation_count integer not null default 0,
  terms_accepted_at timestamptz,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Contato sensível fora do perfil público (só o próprio usuário lê/escreve)
alter table public.profiles drop column if exists contact_channel;

create table if not exists public.profile_private (
  profile_id uuid primary key references public.profiles (id) on delete cascade,
  contact_channel text,
  updated_at timestamptz not null default now()
);

create index if not exists profiles_city_uf_idx on public.profiles (city, state_uf);
create index if not exists profiles_acting_type_idx on public.profiles (acting_type);

-- ---------------------------------------------------------------------------
-- POSTS (oferta | busca) — categorias livres + tags
-- ---------------------------------------------------------------------------
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles (id) on delete cascade,
  title text not null check (char_length(trim(title)) >= 3),
  post_type public.post_type not null,
  category text not null default '',
  tags text[] not null default '{}',
  description text not null,
  format public.format_type not null default 'remoto',
  availability text, -- prazo / janela de disponibilidade
  city text,
  state_uf char(2),
  terms_accepted boolean not null default false,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint posts_terms_required check (terms_accepted = true)
);

create index if not exists posts_author_idx on public.posts (author_id);
create index if not exists posts_type_active_idx on public.posts (post_type, is_active);
create index if not exists posts_tags_gin_idx on public.posts using gin (tags);
create index if not exists posts_category_idx on public.posts (category);

-- ---------------------------------------------------------------------------
-- CONNECTIONS (interesse / troca)
-- ---------------------------------------------------------------------------
create table if not exists public.connections (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id) on delete cascade,
  requester_id uuid not null references public.profiles (id) on delete cascade,
  owner_id uuid not null references public.profiles (id) on delete cascade,
  status public.connection_status not null default 'pendente',
  message text not null default '',
  scope_summary text not null default '',
  -- Canal combinado; sensível — RLS restringe leitura a partes após aceite
  agreed_contact text,
  terms_accepted boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  accepted_at timestamptz,
  completed_at timestamptz,
  constraint connections_distinct_parties check (requester_id <> owner_id),
  constraint connections_terms_required check (terms_accepted = true),
  constraint connections_unique_interest unique (post_id, requester_id)
);

create index if not exists connections_requester_idx on public.connections (requester_id, status);
create index if not exists connections_owner_idx on public.connections (owner_id, status);
create index if not exists connections_post_idx on public.connections (post_id);

-- ---------------------------------------------------------------------------
-- REVIEWS (pós-troca)
-- ---------------------------------------------------------------------------
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  connection_id uuid not null references public.connections (id) on delete cascade,
  reviewer_id uuid not null references public.profiles (id) on delete cascade,
  reviewee_id uuid not null references public.profiles (id) on delete cascade,
  rating smallint not null check (rating between 1 and 5),
  comment text not null default '',
  had_voluntary_gratification boolean not null default false,
  interest_in_job_or_partnership boolean not null default false,
  created_at timestamptz not null default now(),
  constraint reviews_distinct_parties check (reviewer_id <> reviewee_id),
  constraint reviews_one_per_pair unique (connection_id, reviewer_id)
);

create index if not exists reviews_reviewee_idx on public.reviews (reviewee_id);

-- ---------------------------------------------------------------------------
-- lista_espera — preservar se já existir; criar só se ausente
-- ---------------------------------------------------------------------------
create table if not exists public.lista_espera (
  id bigint generated always as identity primary key,
  nome text,
  contato text,
  tipo_interesse text,
  area_ou_talento text,
  cidade_estado text,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- updated_at helper
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists posts_set_updated_at on public.posts;
create trigger posts_set_updated_at
  before update on public.posts
  for each row execute function public.set_updated_at();

drop trigger if exists connections_set_updated_at on public.connections;
create trigger connections_set_updated_at
  before update on public.connections
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Auto-criar profile no signup
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1), '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Recalcular reputação do perfil
-- ---------------------------------------------------------------------------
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
      select round(avg(r.rating)::numeric, 2) from public.reviews r where r.reviewee_id = target
    ), 0),
    reputation_count = coalesce((
      select count(*)::integer from public.reviews r where r.reviewee_id = target
    ), 0)
  where p.id = target;
  return coalesce(new, old);
end;
$$;

drop trigger if exists reviews_refresh_reputation on public.reviews;
create trigger reviews_refresh_reputation
  after insert or update or delete on public.reviews
  for each row execute function public.refresh_reputation();

-- ---------------------------------------------------------------------------
-- Transições de conexão (impede auto-aceite e vazamento de contato)
-- ---------------------------------------------------------------------------
create or replace function public.enforce_connection_transitions()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.post_id is distinct from old.post_id
     or new.requester_id is distinct from old.requester_id
     or new.owner_id is distinct from old.owner_id
     or new.terms_accepted is distinct from old.terms_accepted
  then
    raise exception 'campos imutáveis da conexão';
  end if;

  if old.status = new.status then
    if new.agreed_contact is distinct from old.agreed_contact
       or new.message is distinct from old.message
       or new.scope_summary is distinct from old.scope_summary
    then
      raise exception 'edição não permitida neste status';
    end if;
    return new;
  end if;

  -- Somente o dono do post aceita e define o canal combinado
  if old.status = 'pendente' and new.status = 'aceita' then
    if auth.uid() is distinct from old.owner_id then
      raise exception 'somente o dono do post pode aceitar a conexão';
    end if;
    new.accepted_at := coalesce(new.accepted_at, now());
    return new;
  end if;

  if old.status = 'pendente' and new.status = 'recusada' then
    if auth.uid() is distinct from old.owner_id then
      raise exception 'somente o dono do post pode recusar';
    end if;
    new.agreed_contact := null;
    return new;
  end if;

  -- Solicitante cancela a própria proposta pendente
  if old.status = 'pendente' and new.status = 'cancelada' then
    if auth.uid() is distinct from old.requester_id then
      raise exception 'somente o solicitante pode cancelar';
    end if;
    new.agreed_contact := null;
    return new;
  end if;

  -- Qualquer das partes conclui após aceite; contato permanece congelado
  if old.status = 'aceita' and new.status = 'concluida' then
    if auth.uid() is distinct from old.requester_id
       and auth.uid() is distinct from old.owner_id
    then
      raise exception 'somente as partes podem concluir';
    end if;
    if new.agreed_contact is distinct from old.agreed_contact then
      raise exception 'contato não pode mudar após o aceite';
    end if;
    new.completed_at := coalesce(new.completed_at, now());
    return new;
  end if;

  raise exception 'transição de status não permitida: % -> %', old.status, new.status;
end;
$$;

drop trigger if exists connections_enforce_transitions on public.connections;
create trigger connections_enforce_transitions
  before update on public.connections
  for each row execute function public.enforce_connection_transitions();

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.profile_private enable row level security;
alter table public.posts enable row level security;
alter table public.connections enable row level security;
alter table public.reviews enable row level security;
alter table public.lista_espera enable row level security;

-- profiles (sem canal de contato)
drop policy if exists "profiles_select_public" on public.profiles;
create policy "profiles_select_public"
  on public.profiles for select
  using (true);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles for insert
  with check (auth.uid() = id);

-- profile_private: contato só do próprio usuário
drop policy if exists "profile_private_select_own" on public.profile_private;
create policy "profile_private_select_own"
  on public.profile_private for select
  using (auth.uid() = profile_id);

drop policy if exists "profile_private_insert_own" on public.profile_private;
create policy "profile_private_insert_own"
  on public.profile_private for insert
  with check (auth.uid() = profile_id);

drop policy if exists "profile_private_update_own" on public.profile_private;
create policy "profile_private_update_own"
  on public.profile_private for update
  using (auth.uid() = profile_id)
  with check (auth.uid() = profile_id);

-- posts
drop policy if exists "posts_select_active_or_own" on public.posts;
create policy "posts_select_active_or_own"
  on public.posts for select
  using (is_active = true or author_id = auth.uid());

drop policy if exists "posts_insert_own" on public.posts;
create policy "posts_insert_own"
  on public.posts for insert
  with check (
    author_id = auth.uid()
    and terms_accepted = true
    and exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.terms_accepted_at is not null
    )
  );

drop policy if exists "posts_update_own" on public.posts;
create policy "posts_update_own"
  on public.posts for update
  using (author_id = auth.uid())
  with check (author_id = auth.uid());

drop policy if exists "posts_delete_own" on public.posts;
create policy "posts_delete_own"
  on public.posts for delete
  using (author_id = auth.uid());

-- connections: select só das partes; contato bruto só após aceite/conclusão
drop policy if exists "connections_select_parties" on public.connections;
create policy "connections_select_parties"
  on public.connections for select
  using (auth.uid() = requester_id or auth.uid() = owner_id);

drop policy if exists "connections_insert_requester" on public.connections;
create policy "connections_insert_requester"
  on public.connections for insert
  with check (
    auth.uid() = requester_id
    and status = 'pendente'
    and agreed_contact is null
    and terms_accepted = true
    and exists (
      select 1 from public.profiles p
      where p.id = auth.uid() and p.terms_accepted_at is not null
    )
  );

-- Remove política permissiva antiga (auto-aceite)
drop policy if exists "connections_update_parties" on public.connections;

-- Dono: pendente → aceita | recusada (único caminho para revelar contato)
drop policy if exists "connections_owner_respond" on public.connections;
create policy "connections_owner_respond"
  on public.connections for update
  using (auth.uid() = owner_id and status = 'pendente')
  with check (
    auth.uid() = owner_id
    and status in ('aceita', 'recusada')
  );

-- Solicitante: pendente → cancelada (sem contato)
drop policy if exists "connections_requester_cancel" on public.connections;
create policy "connections_requester_cancel"
  on public.connections for update
  using (auth.uid() = requester_id and status = 'pendente')
  with check (
    auth.uid() = requester_id
    and status = 'cancelada'
    and agreed_contact is null
  );

-- Partes: aceita → concluida (contato congelado pelo trigger)
drop policy if exists "connections_parties_complete" on public.connections;
create policy "connections_parties_complete"
  on public.connections for update
  using (
    status = 'aceita'
    and (auth.uid() = requester_id or auth.uid() = owner_id)
  )
  with check (
    status = 'concluida'
    and (auth.uid() = requester_id or auth.uid() = owner_id)
  );

-- reviews
drop policy if exists "reviews_select_public" on public.reviews;
create policy "reviews_select_public"
  on public.reviews for select
  using (true);

drop policy if exists "reviews_insert_participant" on public.reviews;
create policy "reviews_insert_participant"
  on public.reviews for insert
  with check (
    auth.uid() = reviewer_id
    and exists (
      select 1 from public.connections c
      where c.id = connection_id
        and c.status = 'concluida'
        and (c.requester_id = auth.uid() or c.owner_id = auth.uid())
        and (c.requester_id = reviewee_id or c.owner_id = reviewee_id)
        and c.requester_id <> c.owner_id
    )
  );

-- lista_espera: insert anônimo para marketing; sem leitura pública
drop policy if exists "lista_espera_insert_anon" on public.lista_espera;
create policy "lista_espera_insert_anon"
  on public.lista_espera for insert
  to anon, authenticated
  with check (true);

-- ---------------------------------------------------------------------------
-- View segura: mascara contato até aceite (app deve preferir esta view)
-- ---------------------------------------------------------------------------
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
  c.completed_at
from public.connections c;

comment on table public.profiles is 'Perfis públicos Me Testa — sem canal de contato';
comment on table public.profile_private is 'Contato privado — RLS só do próprio usuário';
comment on table public.posts is 'Ofertas e buscas abertas (sem nicho fixo)';
comment on table public.connections is 'Propostas de conexão/troca voluntária; aceite só pelo dono';
comment on table public.reviews is 'Avaliações pós-troca; gratificação é voluntária';
comment on table public.lista_espera is 'Pré-cadastro/newsletter — não alterar estrutura existente além do IF NOT EXISTS';
