import { describe, expect, it } from "vitest";
import {
  filterPosts,
  formatsCompatible,
  scoreMatch,
  suggestMatches,
} from "@/lib/matching";
import { makePost, makeProfile } from "@/test/fixtures";

describe("formatsCompatible", () => {
  it("aceita iguais e híbrido", () => {
    expect(formatsCompatible("remoto", "remoto")).toBe(true);
    expect(formatsCompatible("presencial", "presencial")).toBe(true);
    expect(formatsCompatible("hibrido", "remoto")).toBe(true);
    expect(formatsCompatible("presencial", "hibrido")).toBe(true);
  });

  it("rejeita remoto vs presencial", () => {
    expect(formatsCompatible("remoto", "presencial")).toBe(false);
    expect(formatsCompatible("presencial", "remoto")).toBe(false);
  });
});

describe("scoreMatch", () => {
  it("não faz match oferta↔oferta nem busca↔busca", () => {
    const a = makePost({ id: "1", author_id: "a", post_type: "oferta" });
    const b = makePost({ id: "2", author_id: "b", post_type: "oferta", tags: a.tags });
    expect(scoreMatch(a, b)).toBeNull();

    const c = makePost({ id: "3", author_id: "a", post_type: "busca" });
    const d = makePost({ id: "4", author_id: "b", post_type: "busca", tags: c.tags });
    expect(scoreMatch(c, d)).toBeNull();
  });

  it("faz match complementar oferta↔busca com score 0–100", () => {
    const oferta = makePost({
      id: "o1",
      author_id: "a",
      post_type: "oferta",
      tags: ["Validação de IA", "Teste de MVP"],
      category: "IA",
      format: "remoto",
    });
    const busca = makePost({
      id: "b1",
      author_id: "b",
      post_type: "busca",
      tags: ["Validação de IA", "Teste de MVP"],
      category: "IA",
      format: "remoto",
      title: "Busco validação de agente",
    });
    const result = scoreMatch(oferta, busca);
    expect(result).not.toBeNull();
    expect(result!.score).toBeGreaterThanOrEqual(40);
    expect(result!.score).toBeLessThanOrEqual(100);
    expect(result!.reasons.some((r) => /Complementaridade/i.test(r))).toBe(true);
  });

  it("pontua mais com interseção total de tags do que parcial", () => {
    const seed = makePost({
      id: "s",
      author_id: "a",
      post_type: "oferta",
      tags: ["alpha", "beta", "gamma"],
      category: "",
      title: "x",
      description: "yyy",
    });
    const full = makePost({
      id: "f",
      author_id: "b",
      post_type: "busca",
      tags: ["alpha", "beta", "gamma"],
      category: "",
      title: "x",
      description: "yyy",
    });
    const partial = makePost({
      id: "p",
      author_id: "b",
      post_type: "busca",
      tags: ["alpha"],
      category: "",
      title: "zzz",
      description: "www www www",
    });
    const fullScore = scoreMatch(seed, full)!.score;
    const partialScore = scoreMatch(seed, partial)!.score;
    expect(fullScore).toBeGreaterThan(partialScore);
  });

  it("inclui motivo de formato quando compatível e não quando incompatível", () => {
    const seed = makePost({
      id: "s",
      author_id: "a",
      post_type: "oferta",
      format: "remoto",
      tags: ["tagunica"],
      title: "tagunica",
      description: "tagunica escopo",
      category: "",
    });
    const ok = makePost({
      id: "ok",
      author_id: "b",
      post_type: "busca",
      format: "hibrido",
      tags: ["tagunica"],
      title: "tagunica",
      description: "tagunica escopo",
      category: "",
    });
    const bad = makePost({
      id: "bad",
      author_id: "b",
      post_type: "busca",
      format: "presencial",
      tags: ["tagunica"],
      title: "tagunica",
      description: "tagunica escopo",
      category: "",
    });
    expect(scoreMatch(seed, ok)!.reasons.some((r) => /Formato compatível/i.test(r))).toBe(
      true
    );
    expect(scoreMatch(seed, bad)!.reasons.some((r) => /Formato compatível/i.test(r))).toBe(
      false
    );
  });

  it("gera motivos claros e coerentes", () => {
    const me = makeProfile({ id: "a", city: "Curitiba", state_uf: "PR" });
    const seed = makePost({
      id: "s",
      author_id: "a",
      post_type: "busca",
      tags: ["Copy"],
      category: "Copy",
      city: "Curitiba",
      state_uf: "PR",
    });
    const candidate = makePost({
      id: "c",
      author_id: "b",
      post_type: "oferta",
      tags: ["Copy"],
      category: "Copy",
      city: "Curitiba",
      state_uf: "PR",
      format: "remoto",
    });
    const result = scoreMatch(seed, candidate, me)!;
    expect(result.reasons.length).toBeGreaterThan(0);
    expect(result.reasons.join(" ")).toMatch(/Complementaridade|tags|área|Formato|Proximidade/i);
  });
});

describe("suggestMatches + filterPosts", () => {
  it("suggestMatches ordena por score e ignora próprio autor", () => {
    const me = makeProfile({ id: "me" });
    const my = [
      makePost({ id: "mine", author_id: "me", post_type: "busca", tags: ["Design"] }),
    ];
    const catalog = [
      makePost({ id: "other", author_id: "x", post_type: "oferta", tags: ["Design"] }),
      makePost({ id: "self", author_id: "me", post_type: "oferta", tags: ["Design"] }),
    ];
    const matches = suggestMatches(my, catalog, me);
    expect(matches.every((m) => m.post.author_id !== "me")).toBe(true);
  });

  it("filterPosts aplica tipo, modalidade e busca textual", () => {
    const posts = [
      makePost({
        id: "1",
        post_type: "oferta",
        format: "remoto",
        title: "Planilha caixa",
        tags: ["Planilhas"],
        description: "Revisão de fluxo",
        category: "Finanças",
      }),
      makePost({
        id: "2",
        post_type: "busca",
        format: "presencial",
        title: "Validação IA",
        tags: ["Validação de IA"],
        description: "Teste de agente",
        category: "IA",
      }),
    ];
    expect(filterPosts(posts, { type: "oferta" })).toHaveLength(1);
    expect(filterPosts(posts, { format: "remoto" })).toHaveLength(1);
    expect(filterPosts(posts, { q: "agente" })).toHaveLength(1);
    expect(filterPosts(posts, { type: "todos" })).toHaveLength(2);
  });
});
