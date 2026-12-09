import { describe, expect, it } from "vitest";
import {
  getValidationScriptPoints,
  hasValidationScript,
  normalizeValidationField,
} from "@/lib/validation-script";
import { makePost } from "@/test/fixtures";
import { isGrowthContribution } from "@/lib/growth";
import { filterPosts } from "@/lib/matching";
import { createInitialLocalState } from "@/lib/seed";

describe("Roteiro de Validação em 3 Pontos", () => {
  it("normaliza campos e detecta roteiro parcial/completo", () => {
    expect(normalizeValidationField("  onboarding  ")).toBe("onboarding");
    expect(normalizeValidationField("   ")).toBeNull();

    const empty = makePost();
    expect(hasValidationScript(empty)).toBe(false);

    const partial = makePost({
      validation_what_to_test: "Fluxo de login",
      validation_where_fails: null,
      validation_expected_return: "3 fricções",
    });
    expect(hasValidationScript(partial)).toBe(true);
    expect(getValidationScriptPoints(partial)).toHaveLength(2);
    expect(getValidationScriptPoints(partial)[0].label).toBe("O que testar");
  });
});

describe("Filtro de contribuições de crescimento", () => {
  it("destaca flag e palavras-chave; filtra growthOnly", () => {
    const flagged = makePost({
      title: "Oferta técnica",
      is_growth_contribution: true,
    });
    expect(isGrowthContribution(flagged)).toBe(true);

    const byKeyword = makePost({
      title: "Revisão de currículo e simulação de entrevista",
      tags: ["Currículo"],
      is_growth_contribution: false,
    });
    expect(isGrowthContribution(byKeyword)).toBe(true);

    const state = createInitialLocalState();
    const growth = filterPosts(state.posts, { growthOnly: true });
    expect(growth.length).toBeGreaterThan(0);
    expect(growth.every((p) => isGrowthContribution(p))).toBe(true);
    expect(growth.some((p) => /mentoria/i.test(p.title))).toBe(true);
  });
});
