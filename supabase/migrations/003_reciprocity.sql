-- Me Testa MVP — 003_reciprocity.sql
-- Regra de reciprocidade após a 1.ª entrega de valor concluída.
-- NÃO altera lista_espera. Execute manualmente após 001 e 002.
--
-- Produto:
-- 1) O 1.º acordo/entrega pode ser concluído sem oferta prévia.
-- 2) Após ≥1 connection.status = 'concluida' envolvendo o usuário,
--    para iniciar um NOVO acordo que CONSOME Testacoins (resgatar oferta
--    de outra pessoa = post_type 'oferta'), o solicitante precisa ter
--    ≥1 post ativo do tipo 'oferta' com testacoins_amount registrado.
-- 3) A oferta pode ser contribuição ao crescimento profissional
--    (mentoria, revisão de currículo/portfólio/pitch, feedback de mercado,
--    validação de ideias/fluxos) — não precisa ser serviço técnico complexo.
--
-- No MVP local a regra é aplicada em createConnectionInState / checkReciprocityGate.
-- Este script documenta helpers SQL para o backend Supabase futuro.

-- ---------------------------------------------------------------------------
-- Helper: contagem de entregas concluídas do usuário
-- ---------------------------------------------------------------------------
create or replace function public.count_completed_deliveries(p_user_id uuid)
returns integer
language sql
stable
as $$
  select count(*)::integer
  from public.connections c
  where c.status = 'concluida'
    and (c.requester_id = p_user_id or c.owner_id = p_user_id);
$$;

comment on function public.count_completed_deliveries(uuid) is
  'Quantidade de trocas/acordos concluídos com sucesso em que o usuário participa.';

-- ---------------------------------------------------------------------------
-- Helper: usuário tem oferta/disponibilidade ativa com TC registrado
-- ---------------------------------------------------------------------------
create or replace function public.has_active_offer_with_tc(p_user_id uuid)
returns boolean
language sql
stable
as $$
  select exists (
    select 1
    from public.posts p
    where p.author_id = p_user_id
      and p.is_active = true
      and p.post_type = 'oferta'
      and p.testacoins_amount is not null
  );
$$;

comment on function public.has_active_offer_with_tc(uuid) is
  'True se o usuário tem ≥1 oferta ativa com valor em Testacoins registrado.';

-- ---------------------------------------------------------------------------
-- Helper: pode solicitar acordo que consome TC (resgatar oferta alheia)
-- ---------------------------------------------------------------------------
create or replace function public.can_request_consuming_agreement(p_user_id uuid)
returns boolean
language sql
stable
as $$
  select
    public.count_completed_deliveries(p_user_id) < 1
    or public.has_active_offer_with_tc(p_user_id);
$$;

comment on function public.can_request_consuming_agreement(uuid) is
  'Após a 1.ª entrega concluída, exige oferta ativa antes de consumir TC em novo acordo.';

-- ---------------------------------------------------------------------------
-- Gate opcional na inserção de connections (solicitar oferta alheia)
-- ---------------------------------------------------------------------------
create or replace function public.enforce_reciprocity_on_connection()
returns trigger
language plpgsql
as $$
declare
  v_post_type text;
  v_author uuid;
begin
  select post_type::text, author_id into v_post_type, v_author
  from public.posts
  where id = new.post_id;

  if v_post_type = 'oferta'
     and new.requester_id is distinct from v_author
     and not public.can_request_consuming_agreement(new.requester_id) then
    raise exception
      'RECIPROCITY_REQUIRED: cadastre ao menos 1 oferta ativa com Testacoins antes de solicitar um novo acordo que consuma TC.';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_connections_reciprocity on public.connections;
create trigger trg_connections_reciprocity
  before insert on public.connections
  for each row
  execute function public.enforce_reciprocity_on_connection();

comment on function public.enforce_reciprocity_on_connection() is
  'Bloqueia insert de conexão em oferta alheia se o solicitante já concluiu ≥1 entrega e não tem oferta ativa.';
