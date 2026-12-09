-- Me Testa MVP — 004_value_innovations.sql
-- Inovações: Roteiro de Validação em 3 Pontos + flag de contribuição de crescimento.
-- NÃO altera lista_espera. Execute manualmente após 001–003.

-- ---------------------------------------------------------------------------
-- POSTS: roteiro de validação (opcional) + destaque de crescimento
-- ---------------------------------------------------------------------------
alter table public.posts
  add column if not exists validation_what_to_test text,
  add column if not exists validation_where_fails text,
  add column if not exists validation_expected_return text,
  add column if not exists is_growth_contribution boolean not null default false;

comment on column public.posts.validation_what_to_test is
  'Roteiro 3 pontos — o que testar (opcional; típico em buscas/validações).';
comment on column public.posts.validation_where_fails is
  'Roteiro 3 pontos — onde costuma falhar (opcional).';
comment on column public.posts.validation_expected_return is
  'Roteiro 3 pontos — retorno esperado (opcional).';
comment on column public.posts.is_growth_contribution is
  'True quando a oferta é contribuição ao crescimento profissional (mentoria, revisões, feedbacks).';

create index if not exists posts_growth_contribution_idx
  on public.posts (is_growth_contribution)
  where is_active = true and is_growth_contribution = true;
