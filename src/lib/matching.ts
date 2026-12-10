import { isGrowthContribution } from "@/lib/growth";
import type { MatchResult, Post, Profile } from "@/lib/types";

function normalize(text: string): string[] {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .split(/[^a-z0-9+#]+/)
    .filter((t) => t.length > 2);
}

function tagSet(post: Post): Set<string> {
  const fromTags = post.tags.map((t) => t.toLowerCase().trim()).filter(Boolean);
  const fromText = [
    ...normalize(post.title),
    ...normalize(post.category),
    ...normalize(post.description),
  ];
  return new Set([...fromTags, ...fromText]);
}

function overlapRatio(a: Set<string>, b: Set<string>): number {
  if (!a.size || !b.size) return 0;
  let hit = 0;
  for (const t of a) if (b.has(t)) hit += 1;
  return hit / Math.min(a.size, b.size);
}

/** remoto↔remoto, presencial↔presencial, híbrido compatível com ambos; remoto≠presencial */
export function formatsCompatible(a: Post["format"], b: Post["format"]): boolean {
  if (a === b) return true;
  if (a === "hibrido" || b === "hibrido") return true;
  return false;
}

function sameRegion(a: Post, b: Post, me?: Profile | null): boolean {
  const myCity = (me?.city || a.city || "").toLowerCase();
  const myUf = (me?.state_uf || a.state_uf || "").toLowerCase();
  const otherCity = (b.city || "").toLowerCase();
  const otherUf = (b.state_uf || "").toLowerCase();
  if (myUf && otherUf && myUf === otherUf) return true;
  if (myCity && otherCity && myCity === otherCity) return true;
  return false;
}

/**
 * Score 0–100 cruzando complementaridade de intenção + tags + formato + região.
 * Base: posts do usuário (seed) × posts candidatos complementares.
 */
export function scoreMatch(
  seed: Post,
  candidate: Post,
  me?: Profile | null
): MatchResult | null {
  if (seed.id === candidate.id) return null;
  if (seed.author_id === candidate.author_id) return null;
  if (seed.post_type === candidate.post_type) return null;

  const reasons: string[] = [];
  let score = 0;

  // Complementaridade oferta ↔ busca
  score += 40;
  reasons.push(
    seed.post_type === "busca"
      ? "Complementaridade oferta ↔ busca (você busca)"
      : "Complementaridade oferta ↔ busca (você oferece)"
  );

  const overlap = overlapRatio(tagSet(seed), tagSet(candidate));
  const tagPoints = Math.round(overlap * 35);
  const sharedTags = seed.tags.filter((t) =>
    candidate.tags.some((c) => c.toLowerCase() === t.toLowerCase())
  );
  if (tagPoints > 0) {
    score += tagPoints;
    if (sharedTags.length) {
      reasons.push(
        `Combina porque você trabalha com ${sharedTags[0]} e esta demonstração envolve ${sharedTags[0]}.`
      );
    } else {
      reasons.push(`Sobreposição de tags/palavras-chave (${Math.round(overlap * 100)}%)`);
    }
  }

  if (
    seed.category &&
    candidate.category &&
    seed.category.toLowerCase() === candidate.category.toLowerCase()
  ) {
    score += 10;
    reasons.push(`Mesma área: ${candidate.category}`);
  }

  if (formatsCompatible(seed.format, candidate.format)) {
    score += 10;
    reasons.push(`Formato compatível (${candidate.format})`);
  }

  if (sameRegion(seed, candidate, me)) {
    score += 5;
    reasons.push("Proximidade de cidade/UF");
  }

  score = Math.max(0, Math.min(100, score));
  if (score < 40) return null;

  return { post: candidate, score, reasons };
}

export function suggestMatches(
  myPosts: Post[],
  catalog: Post[],
  me?: Profile | null,
  limit = 12
): MatchResult[] {
  const byId = new Map<string, MatchResult>();

  for (const seed of myPosts.filter((p) => p.is_active)) {
    for (const candidate of catalog.filter((p) => p.is_active)) {
      const result = scoreMatch(seed, candidate, me);
      if (!result) continue;
      const prev = byId.get(result.post.id);
      if (!prev || result.score > prev.score) byId.set(result.post.id, result);
    }
  }

  // Se o usuário ainda não publicou, cruza pelo acting_type do perfil
  if (!myPosts.length && me) {
    const syntheticType =
      me.acting_type === "oferecer"
        ? ("oferta" as const)
        : me.acting_type === "procurar"
          ? ("busca" as const)
          : null;

    for (const candidate of catalog) {
      if (!candidate.is_active) continue;
      if (candidate.author_id === me.id) continue;
      if (syntheticType && candidate.post_type === syntheticType) continue;
      if (syntheticType && candidate.post_type !== (syntheticType === "oferta" ? "busca" : "oferta")) {
        // oferecer → ver buscas; procurar → ver ofertas; ambos → ambos complementares genéricos
      }

      const virtualSeed: Post = {
        id: "virtual",
        author_id: me.id,
        title: me.bio || me.full_name,
        post_type:
          me.acting_type === "oferecer"
            ? "oferta"
            : me.acting_type === "procurar"
              ? "busca"
              : "oferta",
        category: "",
        tags: normalize(me.bio || ""),
        description: me.bio || "",
        format: "remoto",
        availability: null,
        city: me.city,
        state_uf: me.state_uf,
        testacoins_amount: 0,
        validation_what_to_test: null,
        validation_where_fails: null,
        validation_expected_return: null,
        is_growth_contribution: false,
        dynamic_kind: "padrao",
        available_now: false,
        terms_accepted: true,
        is_active: true,
        created_at: me.created_at,
      };

      // Para "ambos", tenta os dois lados
      const seeds =
        me.acting_type === "ambos"
          ? [
              { ...virtualSeed, post_type: "oferta" as const },
              { ...virtualSeed, post_type: "busca" as const },
            ]
          : [virtualSeed];

      for (const seed of seeds) {
        const result = scoreMatch(seed, candidate, me);
        if (!result) continue;
        const prev = byId.get(result.post.id);
        if (!prev || result.score > prev.score) byId.set(result.post.id, result);
      }
    }
  }

  return [...byId.values()].sort((a, b) => b.score - a.score).slice(0, limit);
}

export function filterPosts(
  posts: Post[],
  opts: {
    q?: string;
    type?: "oferta" | "busca" | "todos";
    tag?: string;
    format?: "remoto" | "presencial" | "hibrido" | "todos";
    growthOnly?: boolean;
    dynamicKind?: "todos" | "padrao" | "relampago" | "desafio";
    availableNowOnly?: boolean;
    urgentOnly?: boolean;
    reverseAuctionOnly?: boolean;
  }
): Post[] {
  const q = (opts.q || "").trim().toLowerCase();
  const tag = (opts.tag || "").trim().toLowerCase();

  return posts.filter((p) => {
    if (!p.is_active) return false;
    if (opts.type && opts.type !== "todos" && p.post_type !== opts.type) return false;
    if (opts.format && opts.format !== "todos" && p.format !== opts.format) return false;
    if (opts.growthOnly && !isGrowthContribution(p)) return false;
    if (
      opts.dynamicKind &&
      opts.dynamicKind !== "todos" &&
      (p.dynamic_kind || "padrao") !== opts.dynamicKind
    ) {
      return false;
    }
    if (opts.availableNowOnly && !p.available_now) return false;
    if (opts.urgentOnly && !p.urgent_window) return false;
    if (opts.reverseAuctionOnly && !p.reverse_auction) return false;
    if (tag) {
      const hay = [...p.tags, p.category, p.title].join(" ").toLowerCase();
      if (!hay.includes(tag)) return false;
    }
    if (q) {
      const hay = [
        p.title,
        p.description,
        p.category,
        ...p.tags,
        p.validation_what_to_test || "",
        p.validation_where_fails || "",
        p.validation_expected_return || "",
      ]
        .join(" ")
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}
