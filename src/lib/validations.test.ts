import { describe, expect, it } from "vitest";
import {
  requireTermsAccepted,
  validateConnectionProposal,
  validatePostForm,
  validateReviewForm,
} from "@/lib/validations";

describe("requireTermsAccepted", () => {
  it("bloqueia publicação/conexão sem aceite dos termos", () => {
    const res = requireTermsAccepted(false);
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.error).toMatch(/voluntária|vínculo|cobrança|sensíveis/i);
    }
  });

  it("libera com aceite marcado", () => {
    expect(requireTermsAccepted(true)).toEqual({ ok: true });
  });
});

describe("validatePostForm", () => {
  it("exige título, descrição e termos", () => {
    expect(
      validatePostForm({
        title: "",
        description: "descrição longa o bastante",
        post_type: "oferta",
        format: "remoto",
        termsAccepted: true,
      }).ok
    ).toBe(false);

    expect(
      validatePostForm({
        title: "Título ok",
        description: "curta",
        post_type: "busca",
        format: "remoto",
        termsAccepted: true,
      }).ok
    ).toBe(false);

    expect(
      validatePostForm({
        title: "Validação de agente de IA",
        description: "Preciso de pessoas reais para testar o fluxo.",
        post_type: "busca",
        format: "remoto",
        termsAccepted: false,
      }).ok
    ).toBe(false);

    expect(
      validatePostForm({
        title: "Validação de agente de IA",
        description: "Preciso de pessoas reais para testar o fluxo.",
        post_type: "busca",
        format: "remoto",
        termsAccepted: true,
      })
    ).toEqual({ ok: true });
  });
});

describe("validateConnectionProposal", () => {
  it("exige mensagem, escopo e termos", () => {
    expect(
      validateConnectionProposal({
        message: "",
        scope_summary: "1 sessão",
        termsAccepted: true,
      }).ok
    ).toBe(false);
    expect(
      validateConnectionProposal({
        message: "Posso ajudar",
        scope_summary: "",
        termsAccepted: true,
      }).ok
    ).toBe(false);
    expect(
      validateConnectionProposal({
        message: "Posso ajudar",
        scope_summary: "1 sessão remota",
        termsAccepted: true,
      })
    ).toEqual({ ok: true });
  });
});

describe("validateReviewForm", () => {
  it("exige nota 1–5 e comentário", () => {
    expect(validateReviewForm({ rating: 0, comment: "bom" }).ok).toBe(false);
    expect(validateReviewForm({ rating: 6, comment: "bom" }).ok).toBe(false);
    expect(validateReviewForm({ rating: 5, comment: "" }).ok).toBe(false);
    expect(validateReviewForm({ rating: 4, comment: "Entrega clara" })).toEqual({
      ok: true,
    });
  });
});
