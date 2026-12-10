-- 016 — Marketing: fila de aprovação dos agentes, prospecção e origem da Lista VIP
-- NÃO altera lista_espera. Idempotente. Aplicar depois de 015.
-- Acesso só pelo servidor (service role) nas rotas /api/admin/marketing e
-- /api/lista-vip/*; anon e authenticated não leem nem gravam.

-- Fila de conteúdo produzido pelos agentes. Nada sai sem status 'aprovado'.
create table if not exists public.marketing_itens (
  id uuid primary key default gen_random_uuid(),
  agente text not null default 'redator',
  tipo text not null default 'post'
    check (tipo in ('post', 'roteiro', 'email', 'mensagem', 'comentario')),
  canal text not null default 'linkedin'
    check (canal in ('linkedin', 'instagram', 'tiktok', 'email', 'whatsapp', 'outro')),
  titulo text not null default '',
  texto text not null default '',
  arte_url text,
  status text not null default 'rascunho'
    check (status in ('rascunho', 'aprovado', 'agendado', 'publicado', 'rejeitado')),
  motivo text,
  agendado_para timestamptz,
  publicado_em timestamptz,
  aprovado_por uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists marketing_itens_status_idx
  on public.marketing_itens (status, agendado_para);

-- Prospecção de parcerias (empresas, comunidades, criadores).
create table if not exists public.marketing_alvos (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  tipo text not null default 'empresa'
    check (tipo in ('empresa', 'rh', 'coworking', 'faculdade', 'comunidade', 'criador', 'outro')),
  pessoa text,
  cargo text,
  link text,
  estagio text not null default 'mapeado'
    check (estagio in ('mapeado', 'aquecendo', 'contatado', 'conversa', 'parceira', 'descartado')),
  proximo_passo text,
  mensagem_sugerida text,
  notas text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists marketing_alvos_estagio_idx
  on public.marketing_alvos (estagio, updated_at desc);

-- Origem, indicação e sequência de e-mails de quem entrou na Lista VIP.
-- Tabela paralela: lista_espera continua intocada.
create table if not exists public.lista_vip_origem (
  id uuid primary key default gen_random_uuid(),
  contato text not null unique,
  nome text,
  codigo text not null unique,
  indicado_por text,
  utm_source text,
  utm_medium text,
  utm_campaign text,
  email_etapa int not null default 0,
  email_proximo_em timestamptz,
  descadastrado_em timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists lista_vip_origem_envio_idx
  on public.lista_vip_origem (email_proximo_em)
  where descadastrado_em is null;
create index if not exists lista_vip_origem_indicado_idx
  on public.lista_vip_origem (indicado_por);

drop trigger if exists marketing_itens_updated_at on public.marketing_itens;
create trigger marketing_itens_updated_at
  before update on public.marketing_itens
  for each row execute function public.set_updated_at();

drop trigger if exists marketing_alvos_updated_at on public.marketing_alvos;
create trigger marketing_alvos_updated_at
  before update on public.marketing_alvos
  for each row execute function public.set_updated_at();

alter table public.marketing_itens enable row level security;
alter table public.marketing_alvos enable row level security;
alter table public.lista_vip_origem enable row level security;

revoke all on public.marketing_itens from anon, authenticated;
revoke all on public.marketing_alvos from anon, authenticated;
revoke all on public.lista_vip_origem from anon, authenticated;
