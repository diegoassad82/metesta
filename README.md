# Me Testa (`metesta`)

Plataforma comunitária aberta — **O palco de quem sabe fazer.**  
Slogan: *Aqui você faz o seu talento brilhar.*

## MVP v1

- Landing + Lista VIP (`lista_espera` no Supabase)
- Auth/perfil (modo demo local; Supabase Auth quando envs estão setadas)
- Publicar oferta/busca com aceite de termos
- Feed Explorar + Matches sugeridos (score 0–100)
- Conexões (pendente → aceita → concluída) + avaliações

## Stack

Next.js 15 · TypeScript · Tailwind · Supabase (Auth + Postgres + RLS) · Vercel

## Setup

```bash
cp .env.example .env.local
# Preencha NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_ANON_KEY
npm install
npm run dev
```

Sem as variáveis, o app sobe em **modo demonstração** com dados de amostra.

### Banco

Execute no SQL Editor do Supabase:

[`supabase/migrations/001_init_metesta_mvp.sql`](./supabase/migrations/001_init_metesta_mvp.sql)

Não remove nem altera dados de `lista_espera`.

Plano técnico: [`docs/PLANO_TECNICO.md`](./docs/PLANO_TECNICO.md)

## Testes

```bash
npm run test          # Vitest (unitário + integração)
npm run test:watch
npm run test:coverage
npm run test:e2e      # Playwright (jornadas E2E offline)
```

Tudo roda 100% offline com repositório local / mocks — sem depender do Supabase.

## Scripts

| Comando | Uso |
|---|---|
| `npm run dev` | Desenvolvimento |
| `npm run build` | Build de produção |
| `npm run start` | Servir build |
| `npm run lint` | ESLint |

## Identidade

- Verde-esmeralda `#059669`
- Dourado/Âmbar `#F59E0B`
- Chumbo `#0F172A`
- Fundo `#F8FAFC`
