-- 018 — Acesso do servidor às tabelas de marketing e leitura mínima da lista_espera
-- Em produção o service_role não tem grants padrão (ver 011). NÃO altera lista_espera:
-- só funções SECURITY DEFINER de leitura, executáveis apenas pelo service_role.
-- Em produção a coluna de data da lista_espera é criado_em (não created_at).

grant select, insert, update, delete
  on public.marketing_itens, public.marketing_alvos, public.lista_vip_origem
  to service_role;

create or replace function public.lista_espera_inscrito_recente(p_contato text, p_desde timestamptz)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (select 1 from public.lista_espera where contato = p_contato and criado_em >= p_desde);
$$;

create or replace function public.lista_espera_datas()
returns setof timestamptz
language sql stable security definer set search_path = public
as $$
  select criado_em from public.lista_espera order by criado_em desc;
$$;

revoke all on function public.lista_espera_inscrito_recente(text, timestamptz) from public, anon, authenticated;
revoke all on function public.lista_espera_datas() from public, anon, authenticated;
grant execute on function public.lista_espera_inscrito_recente(text, timestamptz) to service_role;
grant execute on function public.lista_espera_datas() to service_role;
