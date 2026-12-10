import type { Connection, Post, Profile, Review } from "@/lib/types";

export type DynamicKind = "padrao" | "relampago" | "desafio";

export const DYNAMIC_KIND_LABELS: Record<DynamicKind, string> = {
  padrao: "Padrão",
  relampago: "Teste Relâmpago",
  desafio: "Desafio de Solução",
};

export type ProfileSeal =
  | { id: "verificado"; label: string }
  | { id: "aberto_contratacao"; label: string }
  | { id: "indicado"; label: string }
  | { id: "resolvedor"; label: string };

/** Classe visual (globals.css) de cada selo: cor sólida só para verificado. */
export const SEAL_CHIP_CLASS: Record<ProfileSeal["id"], string> = {
  verificado: "chip-verified",
  resolvedor: "chip-rating",
  indicado: "chip-oferta",
  aberto_contratacao: "chip-new",
};

export type SolverRank = {
  profile: Profile;
  completed: number;
  reputation_avg: number;
  seals: ProfileSeal[];
  score: number;
};

/** Sobreposição de tags/categoria entre post e perfil (afinidade para Relâmpago). */
export function affinityScore(post: Post, profile: Profile): number {
  const postTokens = new Set(
    [...post.tags, post.category, post.title]
      .join(" ")
      .toLowerCase()
      .split(/[^a-z0-9áàâãéêíóôõúç+#]+/)
      .filter((t) => t.length > 2)
  );
  const profileTokens = new Set(
    [profile.bio || "", profile.full_name, profile.acting_type]
      .join(" ")
      .toLowerCase()
      .split(/[^a-z0-9áàâãéêíóôõúç+#]+/)
      .filter((t) => t.length > 2)
  );
  let hits = 0;
  for (const t of postTokens) if (profileTokens.has(t)) hits += 1;
  // bônus por tags explícitas no bio
  for (const tag of post.tags) {
    if ((profile.bio || "").toLowerCase().includes(tag.toLowerCase())) hits += 2;
  }
  return hits;
}

/** Usuários com afinidade para notificação de Teste Relâmpago (exclui autor). */
export function recipientsForRelampago(
  post: Post,
  profiles: Profile[],
  minAffinity = 1
): Profile[] {
  if (post.dynamic_kind !== "relampago") return [];
  return profiles
    .filter((p) => p.id !== post.author_id)
    .map((p) => ({ p, score: affinityScore(post, p) }))
    .filter((x) => x.score >= minAffinity)
    .sort((a, b) => b.score - a.score)
    .map((x) => x.p);
}

export function computeProfileSeals(input: {
  profile: Profile;
  connections: Connection[];
  reviews: Review[];
}): ProfileSeal[] {
  const seals: ProfileSeal[] = [];
  if (input.profile.verification_status === "verificado") {
    seals.push({ id: "verificado", label: "Perfil verificado" });
  }
  const received = input.reviews.filter((r) => r.reviewee_id === input.profile.id);
  if (received.some((r) => r.interest_in_job_or_partnership)) {
    seals.push({ id: "aberto_contratacao", label: "Aberto a contratação/parceria" });
    seals.push({ id: "indicado", label: "Indicado após troca" });
  }
  const completed = input.connections.filter(
    (c) =>
      c.status === "concluida" &&
      (c.owner_id === input.profile.id || c.requester_id === input.profile.id)
  ).length;
  if (completed >= 1 && input.profile.reputation_avg >= 4) {
    seals.push({ id: "resolvedor", label: "Resolvedor em destaque" });
  }
  return seals;
}

/** Ranking de resolvedores: conclusões + reputação + disponibilidade. */
export function rankSolvers(input: {
  profiles: Profile[];
  posts: Post[];
  connections: Connection[];
  reviews: Review[];
  limit?: number;
}): SolverRank[] {
  const limit = input.limit ?? 5;
  return input.profiles
    .map((profile) => {
      const completed = input.connections.filter(
        (c) =>
          c.status === "concluida" &&
          (c.owner_id === profile.id || c.requester_id === profile.id)
      ).length;
      const availableNow = input.posts.some(
        (p) => p.author_id === profile.id && p.is_active && p.available_now
      );
      const seals = computeProfileSeals({
        profile,
        connections: input.connections,
        reviews: input.reviews,
      });
      const score =
        completed * 20 +
        profile.reputation_avg * 10 +
        profile.reputation_count * 2 +
        (availableNow ? 15 : 0) +
        seals.length * 5;
      return {
        profile,
        completed,
        reputation_avg: profile.reputation_avg,
        seals,
        score,
      };
    })
    .filter((r) => r.completed > 0 || r.reputation_avg > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}
