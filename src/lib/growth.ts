import type { Post } from "@/lib/types";

/** Tags/palavras que sinalizam contribuição de crescimento profissional. */
export const GROWTH_TAGS = [
  "Mentoria",
  "Carreira",
  "Currículo",
  "Portfólio",
  "Pitch",
  "Entrevista",
  "Feedback",
] as const;

export const GROWTH_KEYWORDS = [
  "mentoria",
  "orientacao",
  "orientação",
  "carreira",
  "curriculo",
  "currículo",
  "portfolio",
  "portfólio",
  "pitch",
  "entrevista",
  "feedback",
  "crescimento",
] as const;

export function isGrowthContribution(post: Post): boolean {
  if (post.is_growth_contribution) return true;
  const hay = [post.title, post.category, post.description, ...(post.tags || [])]
    .join(" ")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  return GROWTH_KEYWORDS.some((k) =>
    hay.includes(
      k
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
    )
  );
}
