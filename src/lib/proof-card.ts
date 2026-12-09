import type { Connection, Review } from "@/lib/types";

export type ProofCardInput = {
  connection: Connection;
  review: Pick<
    Review,
    "rating" | "comment" | "had_voluntary_gratification" | "interest_in_job_or_partnership"
  >;
  reviewerName?: string;
  revieweeName?: string;
};

export type ProofCardData = {
  title: string;
  scope: string;
  testacoins: number;
  rating: number;
  comment: string;
  hadVoluntaryGratification: boolean;
  openToHireOrPartnership: boolean;
  reviewerName: string;
  revieweeName: string;
  sealLabel: string | null;
};

export function buildProofCardData(input: ProofCardInput): ProofCardData {
  const title = input.connection.post?.title || "Troca no Me Testa";
  const scope = input.connection.scope_summary || title;
  const open = Boolean(input.review.interest_in_job_or_partnership);
  return {
    title,
    scope,
    testacoins: input.connection.testacoins_amount || 0,
    rating: input.review.rating,
    comment: input.review.comment,
    hadVoluntaryGratification: Boolean(input.review.had_voluntary_gratification),
    openToHireOrPartnership: open,
    reviewerName: input.reviewerName || "Participante",
    revieweeName: input.revieweeName || "Participante",
    sealLabel: open ? "Aberto a contratação/parceria" : null,
  };
}

/** Texto estruturado copiável/compartilhável da troca concluída. */
export function formatProofCardText(data: ProofCardData): string {
  const lines = [
    "—— Cartão de Prova de Execução · Me Testa ——",
    `Título: ${data.title}`,
    `Escopo: ${data.scope}`,
    `Valor acordado: ${data.testacoins} TC`,
    `Nota: ${data.rating}/5`,
    `Avaliado: ${data.revieweeName}`,
    `Avaliador: ${data.reviewerName}`,
    `Feedback: ${data.comment}`,
    `Gratificação financeira voluntária: ${data.hadVoluntaryGratification ? "sim" : "não"}`,
    `Interesse em emprego/parceria: ${data.openToHireOrPartnership ? "sim" : "não"}`,
  ];
  if (data.sealLabel) {
    lines.push(`Selo: ${data.sealLabel}`);
  }
  lines.push("Ação voluntária · sem vínculo empregatício · sem cobrança obrigatória");
  lines.push("——————————————————————————————");
  return lines.join("\n");
}
