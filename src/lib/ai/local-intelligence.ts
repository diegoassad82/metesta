import { jaccard, normalizeKey, sanitizePlainText, tokenize } from "@/lib/text-normalize";
import { resolveCanonicalLabel, loadTagCatalog, moderateTag } from "@/lib/tags/catalog";

export type InterestMatchInput = {
  title: string;
  description?: string;
  category?: string;
  tags?: string[];
  interests?: string[];
  profileBio?: string;
};

export type InterestMatchResult = {
  score: number;
  reasons: string[];
  shared: string[];
  source: "local" | "ai";
};

export type AreaExtractResult = {
  areas: string[];
  categories: string[];
  tags: string[];
  source: "local" | "ai";
};

/** Interesses do usuário apenas (perfil/histórico) — nunca tags do post candidato. */
function interestTokens(input: InterestMatchInput): Set<string> {
  return new Set(
    tokenize([...(input.interests || []), input.profileBio || ""].join(" "))
  );
}

function contentTokens(input: InterestMatchInput): Set<string> {
  return new Set(
    tokenize(
      [input.title, input.description || "", input.category || "", ...(input.tags || [])].join(" ")
    )
  );
}

/** Match determinístico título/conteúdo × interesses, com explicação em PT-BR. */
export function matchInterestsLocal(input: InterestMatchInput): InterestMatchResult {
  const title = sanitizePlainText(input.title, 200);
  const interests = interestTokens(input);
  const content = contentTokens(input);
  const sharedTokens = [...content].filter((t) => interests.has(t));
  const overlap = jaccard(content, interests);
  let score = Math.round(overlap * 100);

  const catalog = loadTagCatalog();
  const sharedLabels = Array.from(
    new Set(
      sharedTokens
        .map((t) => resolveCanonicalLabel(t, catalog))
        .filter((l) => moderateTag(l).ok)
    )
  ).slice(0, 4);

  const reasons: string[] = [];
  if (sharedLabels.length) {
    reasons.push(
      `Combina porque você trabalha com ${sharedLabels.slice(0, 2).join(" e ")} e esta demonstração envolve ${sharedLabels[0]}.`
    );
    score = Math.max(score, 55 + Math.min(30, sharedLabels.length * 8));
  } else if (title && interests.size) {
    reasons.push(
      "Há pouca sobreposição direta de áreas — ainda pode fazer sentido se o escopo for exploratório."
    );
    score = Math.min(score, 40);
  } else {
    reasons.push("Publique interesses ou tags no perfil para melhorar o match.");
  }

  if (
    input.category &&
    input.interests?.some((i) => normalizeKey(i) === normalizeKey(input.category || ""))
  ) {
    reasons.push(`Mesma área: ${input.category}.`);
    score = Math.min(100, score + 10);
  }

  return {
    score: Math.max(0, Math.min(100, score)),
    reasons,
    shared: sharedLabels,
    source: "local",
  };
}

/** Extrai áreas/categorias/tags a partir de texto livre (fallback local). */
export function extractAreasLocal(text: string): AreaExtractResult {
  const catalog = loadTagCatalog();
  const cleaned = sanitizePlainText(text, 4000);
  const tokens = tokenize(cleaned);
  const tags: string[] = [];
  for (const t of tokens) {
    const label = resolveCanonicalLabel(t, catalog);
    const mod = moderateTag(label);
    if (!mod.ok) continue;
    const known = catalog.some((c) => c.slug === mod.slug);
    if (known && !tags.includes(label)) tags.push(label);
  }
  const areas = tags.slice(0, 5);
  const categories = tags.slice(0, 3);
  return { areas, categories, tags: tags.slice(0, 8), source: "local" };
}
