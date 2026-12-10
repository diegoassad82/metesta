-- Me Testa MVP — 008_tag_catalog.sql
-- Catálogo dinâmico de tags (semente + uso). NÃO altera lista_espera.
-- Reversível: drop table/indexes below. Retrocompatível com posts.tags text[].

-- ---------------------------------------------------------------------------
-- TAG CATALOG: slug canônico, label, uso, moderação e aliases
-- ---------------------------------------------------------------------------
create table if not exists public.tag_catalog (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  label text not null,
  usage_count integer not null default 0 check (usage_count >= 0),
  moderated boolean not null default false,
  aliases text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.tag_catalog is
  'Catálogo dinâmico de tags/áreas. posts.tags permanece text[]; esta tabela agrega uso e canônicos.';

create index if not exists tag_catalog_usage_idx on public.tag_catalog (usage_count desc);
create index if not exists tag_catalog_slug_idx on public.tag_catalog (slug);

alter table public.tag_catalog enable row level security;

-- Leitura pública do catálogo; escrita só via service role / políticas futuras.
drop policy if exists tag_catalog_read on public.tag_catalog;
create policy tag_catalog_read on public.tag_catalog
  for select using (true);

-- Backfill a partir de posts.tags existentes (idempotente)
insert into public.tag_catalog (slug, label, usage_count, moderated)
select
  lower(regexp_replace(trim(both from t), '\s+', '-', 'g')) as slug,
  trim(both from t) as label,
  count(*)::integer as usage_count,
  true as moderated
from public.posts,
  lateral unnest(tags) as t
where coalesce(trim(both from t), '') <> ''
group by 1, 2
on conflict (slug) do update
  set usage_count = greatest(public.tag_catalog.usage_count, excluded.usage_count),
      updated_at = now();

-- ---------------------------------------------------------------------------
-- Rollback (manual):
-- drop index if exists public.tag_catalog_slug_idx;
-- drop index if exists public.tag_catalog_usage_idx;
-- drop table if exists public.tag_catalog;
-- ---------------------------------------------------------------------------
