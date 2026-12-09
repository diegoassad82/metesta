-- Me Testa MVP — 007_hours_and_auction.sql
-- Horas registradas na oferta, janela urgente e leilão reverso.
-- NÃO altera lista_espera. Execute manualmente após 001–006.

alter table public.posts
  add column if not exists estimated_hours numeric,
  add column if not exists urgent_window boolean not null default false,
  add column if not exists urgent_window_hours integer,
  add column if not exists reverse_auction boolean not null default false;

alter table public.connections
  add column if not exists estimated_hours numeric;

comment on column public.posts.estimated_hours is
  'Horas registradas por quem oferece. Convertidas no total de Testacoins; não é relógio correndo.';
comment on column public.posts.urgent_window is
  'Janela de teste urgente para validação rápida.';
comment on column public.posts.reverse_auction is
  'Demanda que recebe propostas comparáveis (horas e escopo) de quem oferece.';
comment on column public.connections.estimated_hours is
  'Horas da proposta. Em busca, o total em Testacoins nasce daqui e só liquida na conclusão.';
