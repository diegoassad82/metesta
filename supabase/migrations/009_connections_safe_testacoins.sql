-- Me Testa MVP — 009_connections_safe_testacoins.sql
-- Expõe testacoins_amount e estimated_hours (002/007) na view connections_safe.
-- NÃO altera lista_espera. Execute manualmente após 001–008.
-- Colunas novas ficam no fim: "create or replace view" só permite acrescentar.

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
