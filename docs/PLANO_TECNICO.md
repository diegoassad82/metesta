# Me Testa — Plano Técnico MVP v1

## Objetivo
Entregar o MVP da plataforma comunitária **Me Testa** (`metesta.com.br`) com velocidade, clareza jurídica e valor real de matching, preservando a landing e a tabela `lista_espera` já existentes no Supabase.

## Stack recomendada
| Camada | Escolha | Motivo |
|---|---|---|
| Frontend | **Next.js 15 (App Router) + TypeScript + Tailwind** | Deploy limpo na Vercel, SSR/SEO da landing, rotas autenticadas |
| Auth + DB | **Supabase** (Auth e-mail/senha + Postgres + RLS) | Já em uso (`lista_espera`); Auth nativo; políticas por linha |
| Hosting | **Vercel** | Edge/CDN, envs por ambiente, preview de PR |
| Matching | **Client/server scoring** (0–100) | Sem fila extra no v1; evolui depois para RPC/pgvector |
| Ícones/UI | Componentes leves locais | Evita design system genérico; mantém identidade |

## Organização de pastas
```
/
├── docs/PLANO_TECNICO.md
├── supabase/migrations/001_init_metesta_mvp.sql
├── public/                    # favicon, assets
├── src/
│   ├── app/
│   │   ├── page.tsx           # Landing (Lista VIP)
│   │   ├── explorar/          # Feed + Matches sugeridos
│   │   ├── publicar/          # Formulário oferta/busca
│   │   ├── conexoes/          # Painel pendente/aceita/concluída
│   │   ├── perfil/[id]/       # Perfil público + avaliações
│   │   ├── conta/             # Editar perfil
│   │   ├── entrar/            # Login / cadastro
│   │   └── termos/            # Termos voluntários
│   ├── components/            # UI (Brand, PostCard, MatchCard…)
│   ├── lib/
│   │   ├── repositories/      # Supabase + localStorage (fallback automático)
│   │   ├── supabase/          # client, server, middleware helpers
│   │   ├── matching.ts        # score 0–100% + motivos
│   │   ├── seed.ts            # perfis/posts realistas
│   │   ├── app-store.tsx      # estado da UI
│   │   └── types.ts
│   └── styles/globals.css
├── supabase/migrations/001_init_metesta_mvp.sql
└── .env.example
```

## Variáveis de ambiente
```bash
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
# Opcional no v1 (admin/scripts):
# SUPABASE_SERVICE_ROLE_KEY=
```
Sem essas variáveis, o app sobe em **modo demonstração** (dados de amostra), para preview local/Grok Build.

## Modelo de dados (resumo)
- `lista_espera` — **não alterar** (pré-cadastro/newsletter)
- `profiles` — 1:1 com `auth.users`
- `posts` — oferta | busca
- `connections` — interesse → aceite → conclusão (contato só após aceite)
- `reviews` — nota, comentário, flags de gratificação voluntária e interesse comercial

## Matching (v1)
Pontuação 0–100 por complementaridade:
1. Tipo complementar (`oferta` ↔ `busca`) — peso alto
2. Sobreposição de tags / palavras-chave
3. Área/categoria (fuzzy/texto)
4. Formato compatível (remoto/híbrido/presencial)
5. Mesma cidade/UF (bônus regional)

Exibe **motivo do match** junto ao score.

## Segurança / RLS (princípios)
1. `profiles`: leitura pública **sem** canal de contato; escrita só do próprio usuário
2. `profile_private`: e-mail/WhatsApp só legível/escrevível pelo dono
3. `posts`: leitura de ativos; insert/update/delete do autor
4. `connections`: visível só às partes; **somente o dono do post** aceita/recusa; solicitante só cancela; contato (`agreed_contact`) definido no aceite e congelado depois; trigger + policies de transição
5. `reviews`: insert apenas por participante da conexão concluída; 1 review por par (connection + reviewer)
6. `lista_espera`: insert público (anon) para marketing; sem select público
7. Aceite explícito de termos (`terms_accepted_at`) antes de publicar ou propor conexão
8. Copy obrigatória: ação **voluntária**, **sem vínculo empregatício**, **sem cobrança obrigatória**; gratificação = voluntária (nunca “gorjeta”)

## Fluxos do MVP
1. Cadastro/login → perfil (oferecer / procurar / ambos)
2. Publicar oferta ou busca com aceite de termos
3. Explorar (busca + filtros) + aba Matches sugeridos
4. Propor conexão → painel → aceite revela contato
5. Concluir → avaliação + flags (gratificação / convite-emprego)

## Ordem de implementação
1. Schema SQL + RLS
2. Shell Next.js + design tokens da marca
3. Landing + Lista VIP (`lista_espera`)
4. Auth + perfil
5. Publicar + Explorar + matching
6. Conexões + reviews

## Fora do v1 (próximas iterações)
Pagamentos de gratificação, upload de documentos KYC, chat em tempo real, notificações push, ranking avançado/embeddings.
