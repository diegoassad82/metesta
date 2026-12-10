-- 013 — Verificação de identidade: telefone, CPF e documentos cifrados
-- Os valores chegam já cifrados (AES-256-GCM) pelo servidor Next.js; a chave
-- fica só no Vercel (METESTA_ENCRYPTION_KEY), nunca no banco.
-- *_hash = HMAC-SHA256 (unicidade sem decifrar). Acesso só via service role.

create table if not exists public.identity_private (
  profile_id uuid primary key references public.profiles (id) on delete cascade,
  phone_enc text,
  phone_hash text unique,
  phone_last4 text,
  cpf_enc text,
  cpf_hash text unique,
  cpf_last2 text,
  submitted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.identity_documents (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('documento', 'selfie')),
  storage_path text not null unique,
  mime_type text not null,
  size_bytes integer not null check (size_bytes > 0),
  created_at timestamptz not null default now()
);

create index if not exists identity_documents_profile_idx
  on public.identity_documents (profile_id, created_at desc);

alter table public.identity_private enable row level security;
alter table public.identity_documents enable row level security;

-- Sem policies: anon/authenticated não leem nem escrevem.
revoke all on public.identity_private from public, anon, authenticated;
revoke all on public.identity_documents from public, anon, authenticated;

-- Bucket privado; arquivos gravados já cifrados. Sem policies em storage.objects
-- para este bucket: só a service role acessa.
insert into storage.buckets (id, name, public, file_size_limit)
values ('identity-docs', 'identity-docs', false, 6291456)
on conflict (id) do update set public = false;

comment on table public.identity_private is
  'Telefone e CPF cifrados (AES-256-GCM no servidor) + HMAC para unicidade. Somente service role.';
comment on table public.identity_documents is
  'Documento com foto e selfie cifrados no bucket identity-docs. Retidos após aprovação por decisão de produto.';
