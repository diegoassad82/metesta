/**
 * Atalhos de área — IA em destaque, sem engessar a marca.
 * Validação de Ideias e Agentes/Fluxos de IA ficam visíveis ao lado de frentes práticas.
 */
export const FEATURED_SHORTCUTS = [
  {
    id: "ideias",
    label: "Validação de Ideias",
    tag: "Validação de Ideias",
    highlight: true,
    hint: "Testar hipótese, MVP ou pitch com pessoas reais",
  },
  {
    id: "agentes",
    label: "Ajuda com Agentes / Fluxos de IA",
    tag: "Agentes de IA",
    highlight: true,
    hint: "Validar prompts, agentes e automações com olhos humanos",
  },
  {
    id: "design",
    label: "Design",
    tag: "Design",
    highlight: false,
    hint: "Artes, UI e direção visual em escopos curtos",
  },
  {
    id: "planilhas",
    label: "Planilhas",
    tag: "Planilhas",
    highlight: false,
    hint: "Fluxo de caixa, modelos e organização",
  },
  {
    id: "atendimento",
    label: "Atendimento",
    tag: "Atendimento",
    highlight: false,
    hint: "Scripts, WhatsApp e experiência do cliente",
  },
  {
    id: "mentoria",
    label: "Mentoria / Carreira",
    tag: "Mentoria",
    highlight: false,
    hint: "Orientação, currículo, pitch e entrevistas",
  },
] as const;

export const PUBLISH_EXAMPLES = [
  {
    title: "Busco validação humana da minha ideia de marketplace local",
    tags: ["Validação de Ideias", "Teste de MVP"],
    post_type: "busca" as const,
  },
  {
    title: "Preciso de pessoas reais testando meu agente de follow-up",
    tags: ["Agentes de IA", "Validação de IA"],
    post_type: "busca" as const,
  },
  {
    title: "Ofereço revisão de planilha de fluxo de caixa",
    tags: ["Planilhas"],
    post_type: "oferta" as const,
  },
  {
    title: "Ofereço mentoria de carreira e simulação de entrevista",
    tags: ["Mentoria", "Feedback"],
    post_type: "oferta" as const,
  },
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
