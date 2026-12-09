-- Me Testa MVP — 002_testacoins.sql
-- Créditos internos de troca comunitária (Testacoins).
-- NÃO altera lista_espera. Execute manualmente após 001_init_metesta_mvp.sql.

-- ---------------------------------------------------------------------------
-- PROFILES: saldo de Testacoins
-- ---------------------------------------------------------------------------
alter table public.profiles
  add column if not exists testacoins_balance integer not null default 0
  check (testacoins_balance >= 0);

comment on column public.profiles.testacoins_balance is
  'Saldo de Testacoins: crédito interno de troca comunitária/demonstração (sem conversão automática em dinheiro).';

-- ---------------------------------------------------------------------------
-- POSTS: valor sugerido em Testacoins (recompensa/custo ao concluir)
-- ---------------------------------------------------------------------------
alter table public.posts
  add column if not exists testacoins_amount integer not null default 0
  check (testacoins_amount >= 0);

comment on column public.posts.testacoins_amount is
  'Valor sugerido em Testacoins (porte/complexidade). O valor final é o acordado e registrado na connection. Não depende de horas por relógio. Só move saldo na conclusão.';

-- ---------------------------------------------------------------------------
-- CONNECTIONS: valor acordado (copiado do post na proposta; pode ser ajustado)
-- ---------------------------------------------------------------------------
alter table public.connections
  add column if not exists testacoins_amount integer not null default 0
  check (testacoins_amount >= 0);

comment on column public.connections.testacoins_amount is
  'Valor acordado entre as partes e registrado na plataforma. Transferido somente quando status = concluida (sem contagem automática de horas).';
-- ---------------------------------------------------------------------------
-- LEDGER: extrato de movimentações
-- ---------------------------------------------------------------------------
do $$ begin
  create type public.testacoin_entry_type as enum ('credito', 'debito', 'ajuste');
exception when duplicate_object then null; end $$;

create table if not exists public.testacoin_ledger (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles (id) on delete cascade,
  connection_id uuid references public.connections (id) on delete set null,
  entry_type public.testacoin_entry_type not null,
  amount integer not null check (amount > 0),
  balance_after integer not null check (balance_after >= 0),
  description text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists testacoin_ledger_profile_idx
  on public.testacoin_ledger (profile_id, created_at desc);

create index if not exists testacoin_ledger_connection_idx
  on public.testacoin_ledger (connection_id);

-- Evita liquidar a mesma conexão duas vezes
create unique index if not exists testacoin_ledger_unique_credit_per_connection
  on public.testacoin_ledger (connection_id, profile_id, entry_type)
  where connection_id is not null;

alter table public.testacoin_ledger enable row level security;

drop policy if exists testacoin_ledger_select_own on public.testacoin_ledger;
create policy testacoin_ledger_select_own
  on public.testacoin_ledger for select
  using (auth.uid() = profile_id);

-- Inserts apenas via service role / trigger de conclusão (sem insert direto do cliente)
drop policy if exists testacoin_ledger_no_client_write on public.testacoin_ledger;
-- Intencionalmente sem policy de insert/update/delete para authenticated:
-- liquidação deve ocorrer no backend/trigger ao marcar connection concluida.

-- ---------------------------------------------------------------------------
-- Função: liquidar Testacoins na conclusão
-- ---------------------------------------------------------------------------
create or replace function public.settle_testacoins_on_complete()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_post public.posts%rowtype;
  v_payer uuid;
  v_payee uuid;
  v_amount integer;
  v_payer_bal integer;
  v_payee_bal integer;
begin
  if new.status is distinct from 'concluida' then
    return new;
  end if;
  if old.status = 'concluida' then
    return new;
  end if;

  v_amount := coalesce(new.testacoins_amount, 0);
  if v_amount <= 0 then
    return new;
  end if;

  -- Já liquidado?
  if exists (
    select 1 from public.testacoin_ledger
    where connection_id = new.id and entry_type = 'credito'
  ) then
    return new;
  end if;

  select * into v_post from public.posts where id = new.post_id;
  if not found then
    raise exception 'Post da conexão não encontrado';
  end if;

  if v_post.post_type = 'oferta' then
    v_payer := new.requester_id;
    v_payee := new.owner_id;
  else
    v_payer := new.owner_id;
    v_payee := new.requester_id;
  end if;

  select testacoins_balance into v_payer_bal from public.profiles where id = v_payer for update;
  select testacoins_balance into v_payee_bal from public.profiles where id = v_payee for update;

  if v_payer_bal < v_amount then
    raise exception 'Saldo insuficiente de Testacoins para concluir a troca (% < %)', v_payer_bal, v_amount;
  end if;

  update public.profiles set testacoins_balance = v_payer_bal - v_amount, updated_at = now()
    where id = v_payer;
  update public.profiles set testacoins_balance = v_payee_bal + v_amount, updated_at = now()
    where id = v_payee;

  insert into public.testacoin_ledger (profile_id, connection_id, entry_type, amount, balance_after, description)
  values
    (v_payer, new.id, 'debito', v_amount, v_payer_bal - v_amount,
     'Resgate/conclusão de troca comunitária'),
    (v_payee, new.id, 'credito', v_amount, v_payee_bal + v_amount,
     'Crédito por entrega/validação concluída');

  return new;
end;
$$;

drop trigger if exists trg_settle_testacoins on public.connections;
create trigger trg_settle_testacoins
  after update of status on public.connections
  for each row
  execute function public.settle_testacoins_on_complete();
