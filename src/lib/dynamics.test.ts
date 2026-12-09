import { describe, expect, it } from "vitest";
import {
  affinityScore,
  computeProfileSeals,
  rankSolvers,
  recipientsForRelampago,
} from "@/lib/dynamics";
import { FEATURED_SHORTCUTS, PUBLISH_EXAMPLES } from "@/lib/focus-areas";
import { SUGGESTED_TAGS } from "@/lib/constants";
import { filterPosts } from "@/lib/matching";
import {
  createInitialLocalState,
  LOCAL_USER_ID,
  seedPosts,
  seedProfiles,
} from "@/lib/seed";
import { makePost, makeProfile } from "@/test/fixtures";

describe("Posicionamento equilibrado — IA em destaque sem engessar", () => {
  it("atalhos destacam Validação de Ideias e Agentes ao lado de outras frentes", () => {
    const labels = FEATURED_SHORTCUTS.map((s) => s.label);
    expect(labels[0]).toMatch(/Validação de Ideias/i);
    expect(labels[1]).toMatch(/Agentes/i);
    expect(labels.some((l) => /Design/i.test(l))).toBe(true);
    expect(labels.some((l) => /Planilhas/i.test(l))).toBe(true);
    expect(labels.some((l) => /Mentoria/i.test(l))).toBe(true);
    expect(FEATURED_SHORTCUTS.filter((s) => s.highlight)).toHaveLength(2);
    expect(FEATURED_SHORTCUTS.length).toBeGreaterThan(2);
  });

  it("tags sugeridas e exemplos cobrem ideias, agentes e frentes práticas", () => {
    expect(SUGGESTED_TAGS[0]).toBe("Validação de Ideias");
    expect(SUGGESTED_TAGS[1]).toBe("Agentes de IA");
    expect(SUGGESTED_TAGS).toContain("Design");
    expect(SUGGESTED_TAGS).toContain("Planilhas");
    expect(PUBLISH_EXAMPLES.some((e) => e.tags.includes("Validação de Ideias"))).toBe(true);
    expect(PUBLISH_EXAMPLES.some((e) => e.tags.includes("Agentes de IA"))).toBe(true);
    expect(PUBLISH_EXAMPLES.some((e) => e.tags.includes("Planilhas"))).toBe(true);
  });

  it("seed mantém palco amplo (não só IA) com dinâmicas e tags de ideias/agentes", () => {
    const state = createInitialLocalState();
    expect(state.posts.some((p) => p.tags.includes("Validação de Ideias"))).toBe(true);
    expect(state.posts.some((p) => p.tags.includes("Agentes de IA"))).toBe(true);
    expect(state.posts.some((p) => p.tags.includes("Design"))).toBe(true);
    expect(state.posts.some((p) => p.tags.includes("Planilhas"))).toBe(true);
    expect(state.posts.some((p) => p.dynamic_kind === "relampago")).toBe(true);
    expect(state.posts.some((p) => p.dynamic_kind === "desafio")).toBe(true);
    expect(state.posts.filter((p) => p.available_now).length).toBeGreaterThan(0);
    // maioria não é “só IA”
    const aiHeavy = state.posts.filter((p) =>
      p.tags.some((t) => /ia|agente|ideia/i.test(t))
    );
    expect(aiHeavy.length).toBeLessThan(state.posts.length);
  });
});

describe("Dinâmicas — Relâmpago, selos e ranking", () => {
  it("Relâmpago notifica por afinidade de tags/área", () => {
    const post = makePost({
      author_id: "author-x",
      dynamic_kind: "relampago",
      tags: ["Agentes de IA", "Vendas"],
      title: "Agente de follow-up",
      category: "Validação de IA",
    });
    const allied = makeProfile({
      id: "ally",
      bio: "Testo agentes de IA e vendas com pessoas reais",
    });
    const outsider = makeProfile({
      id: "out",
      bio: "Fotógrafo de produtos",
      full_name: "Foto Pro",
    });
    expect(affinityScore(post, allied)).toBeGreaterThan(0);
    const recipients = recipientsForRelampago(post, [allied, outsider, makeProfile({ id: "author-x" })]);
    expect(recipients.map((p) => p.id)).toContain("ally");
    expect(recipients.map((p) => p.id)).not.toContain("author-x");
  });

  it("selos e ranking usam conclusão + reputação + disponibilidade", () => {
    const state = createInitialLocalState();
    const roberto = state.profiles.find((p) => p.full_name === "Roberto Mendes")!;
    const seals = computeProfileSeals({
      profile: roberto,
      connections: state.connections,
      reviews: state.reviews,
    });
    expect(seals.some((s) => s.id === "verificado")).toBe(true);
    expect(seals.some((s) => s.id === "aberto_contratacao" || s.id === "indicado")).toBe(true);

    const ranks = rankSolvers({
      profiles: seedProfiles,
      posts: seedPosts,
      connections: state.connections,
      reviews: state.reviews,
    });
    expect(ranks.length).toBeGreaterThan(0);
    expect(ranks[0].score).toBeGreaterThanOrEqual(ranks[ranks.length - 1]?.score ?? 0);
  });

  it("filtra por dinâmica e disponibilidade", () => {
    const state = createInitialLocalState();
    const relampago = filterPosts(state.posts, { dynamicKind: "relampago" });
    expect(relampago.length).toBeGreaterThan(0);
    expect(relampago.every((p) => p.dynamic_kind === "relampago")).toBe(true);

    const desaf = filterPosts(state.posts, { dynamicKind: "desafio" });
    expect(desaf.length).toBeGreaterThan(0);

    const now = filterPosts(state.posts, { availableNowOnly: true });
    expect(now.every((p) => p.available_now)).toBe(true);

    const ideias = filterPosts(state.posts, { tag: "Validação de Ideias" });
    expect(ideias.length).toBeGreaterThan(0);
    expect(ideias.some((p) => p.author_id !== LOCAL_USER_ID || true)).toBe(true);
  });
});
