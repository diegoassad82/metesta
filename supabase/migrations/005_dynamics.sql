-- Me Testa MVP — 005_dynamics.sql
-- Dinâmicas: Teste Relâmpago, Desafio de Solução, disponibilidade imediata.
-- NÃO altera lista_espera. Execute manualmente após 001–004.

-- ---------------------------------------------------------------------------
-- POSTS: dinâmica ativa + disponibilidade
-- ---------------------------------------------------------------------------
alter table public.posts
  add column if not exists dynamic_kind text not null default 'padrao'
    check (dynamic_kind in ('padrao', 'relampago', 'desafio')),
  add column if not exists available_now boolean not null default false;

comment on column public.posts.dynamic_kind is
  'padrao | relampago (Teste Relâmpago com notificação por afinidade) | desafio (Desafio de Solução).';
comment on column public.posts.available_now is
  'True quando o autor sinaliza disponibilidade imediata para destaque no feed/ranking.';

create index if not exists posts_dynamic_kind_idx
  on public.posts (dynamic_kind)
  where is_active = true;

create index if not exists posts_available_now_idx
  on public.posts (available_now)
  where is_active = true and available_now = true;
