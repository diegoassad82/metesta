# Me Testa (`metesta`)

Plataforma comunitária aberta — **O palco de quem sabe fazer.**  
Slogan: *Aqui você faz o seu talento brilhar.*

## MVP v1 — 5 telas do protótipo

1. **Vitrine** (`/`) — landing, jornada, blindagem jurídica e Lista VIP (`lista_espera`)
2. **Explorar & Matches** (`/explorar`) — busca, filtros, tags e Matches Inteligentes (0–100%)
3. **+ Publicar** (`/publicar`) — Oferecer ou Procurar / Validar com TC acordados
4. **Minhas Conexões** (`/conexoes`) — recebidas/enviadas/andamento/concluídas + pós-troca
5. **Perfil & Carteira** (`/carteira`) — reputação, saldo e extrato de Testacoins

Também: auth/perfil (demo local ou Supabase), repositório localStorage com fallback Supabase.

### Reciprocidade após a 1.ª entrega
O 1.º acordo conclui normalmente. Depois disso, para **solicitar um novo acordo que consuma Testacoins** (resgatar oferta), é preciso ter **≥1 oferta ativa** com valor em TC — pode ser mentoria, revisão de currículo/portfólio/pitch, simulação de entrevista ou feedback de mercado.

### Inovações de valor
- **Roteiro de Validação em 3 Pontos** (o que testar / onde falha / retorno esperado) na publicação e nos cards
- **Cartão de Prova de Execução** pós-troca (copiável; selo “Aberto a contratação/parceria”)
- **Filtro de contribuições de crescimento** no Explorar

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
