import type { FormatType, PostType } from "@/lib/types";

export type ValidationResult = { ok: true } | { ok: false; error: string };

/** Aceite obrigatório dos termos de blindagem */
export function requireTermsAccepted(accepted: boolean): ValidationResult {
  if (!accepted) {
    return {
      ok: false,
      error:
        "Aceite os termos: ação voluntária, sem vínculo empregatício, sem cobrança obrigatória e sem compartilhar dados sensíveis.",
    };
  }
  return { ok: true };
}

export function validatePostForm(input: {
  title: string;
  description: string;
  post_type: PostType;
  format: FormatType;
  termsAccepted: boolean;
}): ValidationResult {
  const terms = requireTermsAccepted(input.termsAccepted);
  if (!terms.ok) return terms;
  if (!input.title.trim() || input.title.trim().length < 3) {
    return { ok: false, error: "Título obrigatório (mín. 3 caracteres)." };
  }
  if (!input.description.trim() || input.description.trim().length < 10) {
    return { ok: false, error: "Descrição do escopo obrigatória." };
  }
  if (!input.post_type) return { ok: false, error: "Tipo (oferta/busca) obrigatório." };
  if (!input.format) return { ok: false, error: "Formato obrigatório." };
  return { ok: true };
}

export function validateConnectionProposal(input: {
  message: string;
  scope_summary: string;
  termsAccepted: boolean;
}): ValidationResult {
  const terms = requireTermsAccepted(input.termsAccepted);
  if (!terms.ok) return terms;
  if (!input.message.trim()) {
    return { ok: false, error: "Mensagem inicial obrigatória." };
  }
  if (!input.scope_summary.trim()) {
    return { ok: false, error: "Resumo de escopo obrigatório." };
  }
  return { ok: true };
}

export function validateReviewForm(input: {
  rating: number;
  comment: string;
}): ValidationResult {
  if (!Number.isInteger(input.rating) || input.rating < 1 || input.rating > 5) {
    return { ok: false, error: "Nota obrigatória entre 1 e 5." };
  }
  if (!input.comment.trim()) {
    return { ok: false, error: "Comentário sobre a entrega/validação é obrigatório." };
  }
  return { ok: true };
}
