import type { Connection, Post } from "@/lib/types";

/** Contribuições genuínas (não precisam ser serviço técnico complexo). */
export const PROFESSIONAL_GROWTH_CONTRIBUTIONS = [
  "Mentoria / orientação de carreira",
  "Revisão de currículo, portfólio ou pitch",
  "Simulação de entrevista",
  "Feedback prático de mercado",
  "Validação de ideias, protótipos ou fluxos de IA",
] as const;

export const RECIPROCITY_NOTICE =
  "Para enviar uma proposta de troca, cadastre ao menos um serviço disponível. Pode ser mentoria, revisão de currículo, validação de ideias ou outra oferta ativa.";

export const RECIPROCITY_ERROR_CODE = "RECIPROCITY_REQUIRED" as const;

export type ReciprocityGate =
  | { ok: true; completedCount: number; hasActiveOffer: boolean; consumesTc: boolean }
  | {
      ok: false;
      code: typeof RECIPROCITY_ERROR_CODE;
      error: string;
      completedCount: number;
      hasActiveOffer: boolean;
      consumesTc: true;
    };

export function countCompletedDeliveries(
  userId: string,
  connections: Connection[]
): number {
  return connections.filter(
    (c) =>
      c.status === "concluida" &&
      (c.requester_id === userId || c.owner_id === userId)
  ).length;
}

/** Oferta/disponibilidade ativa com valor em TC registrado na plataforma. */
export function hasActiveOfferWithTc(userId: string, posts: Post[]): boolean {
  return posts.some(
    (p) =>
      p.author_id === userId &&
      p.is_active &&
      p.post_type === "oferta" &&
      Number.isFinite(Number(p.testacoins_amount))
  );
}

/**
 * Acordo que consome TC: resgatar/solicitar uma oferta de outra pessoa
 * (solicitante é o pagador na liquidação).
 */
export function isConsumingAgreement(post: Post): boolean {
  return post.post_type === "oferta";
}

/**
 * 1.º acordo livre. Após ≥1 entrega concluída, para iniciar acordo que
 * consome TC exige ≥1 oferta ativa com TC registrado.
 */
export function checkReciprocityGate(input: {
  userId: string;
  posts: Post[];
  connections: Connection[];
  targetPost: Post;
}): ReciprocityGate {
  const completedCount = countCompletedDeliveries(input.userId, input.connections);
  const hasActiveOffer = hasActiveOfferWithTc(input.userId, input.posts);
  const consumesTc = isConsumingAgreement(input.targetPost);

  if (!hasActiveOffer) {
    return {
      ok: false,
      code: RECIPROCITY_ERROR_CODE,
      completedCount,
      hasActiveOffer: false,
      consumesTc: true,
      error:
        "Para enviar uma proposta de troca, cadastre ao menos um serviço disponível (oferta ativa). Vale mentoria, revisão de currículo ou validação de ideias.",
    };
  }

  if (!consumesTc) {
    return { ok: true, completedCount, hasActiveOffer, consumesTc: false };
  }

  if (completedCount < 1) {
    return { ok: true, completedCount, hasActiveOffer, consumesTc: true };
  }

  if (hasActiveOffer) {
    return { ok: true, completedCount, hasActiveOffer, consumesTc: true };
  }

  return {
    ok: false,
    code: RECIPROCITY_ERROR_CODE,
    completedCount,
    hasActiveOffer: false,
    consumesTc: true,
    error:
      "Depois da sua 1.ª entrega concluída, cadastre ao menos 1 oferta/disponibilidade ativa (com valor em Testacoins) antes de solicitar um novo acordo que consuma TC. Vale mentoria, revisão de currículo/portfólio/pitch, feedback de mercado ou validação de ideias — contribuição genuína ao crescimento da comunidade.",
  };
}
