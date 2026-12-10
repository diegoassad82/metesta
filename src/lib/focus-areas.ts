/**
 * Seeds e textos de orientação — IA em destaque equilibrado, sem cards de atalho.
 * Listas fixas servem só como semente; o catálogo dinâmico aprende com o uso.
 */

export const FIELD_HINTS = {
  title:
    "Título claro do que você oferece ou precisa. Ex.: 'Ofereço revisão de planilha de fluxo de caixa'.",
  category:
    "Área livre. Ex.: 'Design', 'Validação de Ideias', 'Atendimento' ou 'Agentes de IA'.",
  description:
    "Descreva o escopo em poucas linhas. Ex.: 'Faço edição de vídeo curto para redes sociais em 48h'.",
  tags:
    "Tags aprendem com o uso na comunidade. Ex.: Validação de Ideias, Planilhas, Mentoria.",
  search:
    "Busque por talento, ideia ou área. Ex.: 'agente de follow-up' ou 'mentoria de carreira'.",
  bio: "Conte o que você sabe fazer. Ex.: 'Testo fluxos de atendimento e validação de MVP com pessoas reais'.",
  waitlistArea:
    "Qual talento você oferece — ou que ajuda / ideia procura? Ex.: 'Sou designer…' / 'Tenho um app e preciso de testers'.",
} as const;

/** Semente de áreas em destaque (não renderizar como grade de cards). */
export const AREA_SEED_HINTS = [
  {
    tag: "Validação de Ideias",
    hint: "Testar hipótese, MVP ou pitch com pessoas reais",
  },
  {
    tag: "Agentes de IA",
    hint: "Validar prompts, agentes e automações com olhos humanos",
  },
  { tag: "Design", hint: "Artes, UI e direção visual em escopos curtos" },
  { tag: "Planilhas", hint: "Fluxo de caixa, modelos e organização" },
  { tag: "Atendimento", hint: "Scripts, WhatsApp e experiência do cliente" },
  { tag: "Mentoria", hint: "Orientação, currículo, pitch e entrevistas" },
] as const;

export function isAiRelatedTag(tag: string): boolean {
  const t = tag.toLowerCase();
  return (
    t.includes("ia") ||
    t.includes("agente") ||
    t.includes("ideia") ||
    t.includes("validação de ideias") ||
    t.includes("validacao de ideias")
  );
}
