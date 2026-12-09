import { describe, expect, it } from "vitest";
import { buildProofCardData, formatProofCardText } from "@/lib/proof-card";
import { makeConnection, makePost } from "@/test/fixtures";

describe("Cartão de Prova de Execução", () => {
  it("monta resumo estruturado com selo quando há interesse em emprego/parceria", () => {
    const connection = makeConnection({
      post: makePost({ title: "Revisão de pitch" }),
      scope_summary: "1 sessão remota",
      testacoins_amount: 20,
    });
    const data = buildProofCardData({
      connection,
      review: {
        rating: 5,
        comment: "Entrega clara e objetiva.",
        had_voluntary_gratification: true,
        interest_in_job_or_partnership: true,
      },
      reviewerName: "Você",
      revieweeName: "Helena",
    });
    expect(data.sealLabel).toBe("Aberto a contratação/parceria");
    expect(data.testacoins).toBe(20);
    expect(data.hadVoluntaryGratification).toBe(true);

    const text = formatProofCardText(data);
    expect(text).toMatch(/Cartão de Prova de Execução/i);
    expect(text).toMatch(/Valor acordado: 20 TC/);
    expect(text).toMatch(/Gratificação financeira voluntária: sim/);
    expect(text).toMatch(/Selo: Aberto a contratação\/parceria/);
    expect(text.toLowerCase()).not.toContain("gorjeta");
  });

  it("omite selo quando não há interesse comercial", () => {
    const data = buildProofCardData({
      connection: makeConnection({ post: makePost({ title: "Teste" }) }),
      review: {
        rating: 4,
        comment: "Ok",
        had_voluntary_gratification: false,
        interest_in_job_or_partnership: false,
      },
    });
    expect(data.sealLabel).toBeNull();
    expect(formatProofCardText(data)).not.toMatch(/Selo:/);
  });
});
