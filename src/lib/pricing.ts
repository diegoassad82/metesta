import type { Post } from "@/lib/types";

/** 1 hora registrada na oferta vira este total. Não é contagem de relógio. */
export const TESTACOINS_PER_HOUR = 5;

export function hoursToTestacoins(hours: number): number {
  if (!Number.isFinite(hours) || hours <= 0) return 0;
  const rounded = Math.round(hours * 10) / 10;
  return Math.round(rounded * TESTACOINS_PER_HOUR);
}

export function formatTestacoins(amount: number): string {
  return `${Math.max(0, Math.floor(amount))} Testacoins`;
}

/** Horas da oferta. Busca não tem preço fechado na vitrine. */
export function registeredHours(
  post: Pick<Post, "post_type" | "estimated_hours" | "testacoins_amount">
): number | null {
  if (post.post_type !== "oferta") return null;
  if (typeof post.estimated_hours === "number" && post.estimated_hours > 0) {
    return post.estimated_hours;
  }
  if (post.testacoins_amount > 0) return post.testacoins_amount / TESTACOINS_PER_HOUR;
  return null;
}

export function showcaseTestacoins(
  post: Pick<Post, "post_type" | "estimated_hours" | "testacoins_amount">
): number | null {
  const hours = registeredHours(post);
  if (hours == null) return null;
  return hoursToTestacoins(hours);
}

export function testacoinHint(
  post: Pick<Post, "post_type" | "reverse_auction">
): string {
  if (post.post_type === "oferta") {
    return "Esta atividade rende Testacoins a quem oferece quando a troca é concluída. Quem propõe assume o custo. As horas são registradas no total, sem contagem automática de relógio.";
  }
  if (post.reverse_auction) {
    return "Leilão reverso: quem oferece envia horas e escopo. Os Testacoins só são consolidados depois da conclusão e do OK na plataforma.";
  }
  return "Esta busca não tem preço fechado na vitrine. Os Testacoins são consolidados depois da conclusão e do OK na plataforma.";
}
