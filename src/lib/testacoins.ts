import { formatTestacoins } from "@/lib/pricing";
import type {
  Connection,
  Post,
  Profile,
  TestacoinLedgerEntry,
} from "@/lib/types";

export const TESTACOINS_NOTICE =
  "Testacoins são créditos internos de troca comunitária no Me Testa. Quem oferece registra horas, convertidas no total em Testacoins. Quem busca não publica preço fechado: o total fica acordado entre as partes e é consolidado depois da conclusão e do OK. Não há contagem automática de relógio nem conversão automática em dinheiro. Ação voluntária, sem vínculo empregatício e sem cobrança obrigatória. Gratificação financeira, se houver, é sempre voluntária e separada.";

/** Sugestões rápidas por porte/complexidade acordada (não por relógio). */
export const TESTACOIN_SUGGESTIONS = [
  { label: "Rápido", amount: 10, hint: "escopo curto acordado" },
  { label: "Padrão", amount: 25, hint: "entrega média acordada" },
  { label: "Completo", amount: 50, hint: "escopo maior acordado" },
] as const;

export function normalizeAgreedTestacoins(value: unknown): number {
  const n = Math.floor(Number(value));
  if (!Number.isFinite(n) || n < 0) return 0;
  return n;
}

export function formatAgreementLabel(amount: number): string {
  return formatTestacoins(amount);
}

export function ledgerDescriptionForAgreement(input: {
  entryType: "credito" | "debito";
  amount: number;
  postTitle: string;
  scopeSummary?: string | null;
}): string {
  const scope = (input.scopeSummary || "").trim();
  const base =
    input.entryType === "credito"
      ? `Crédito do acordo concluído · ${input.amount} TC`
      : `Débito do acordo concluído · ${input.amount} TC`;
  const ref = scope ? `${scope} · ${input.postTitle}` : input.postTitle;
  return `${base} · ${ref}`;
}

export type SettlementParties = {
  payerId: string;
  payeeId: string;
};

/** Oferta: solicitante paga o prestador (dono). Busca: dono paga quem ajudou (solicitante). */
export function partiesForSettlement(
  post: Post,
  connection: Connection
): SettlementParties {
  if (post.post_type === "oferta") {
    return { payerId: connection.requester_id, payeeId: connection.owner_id };
  }
  return { payerId: connection.owner_id, payeeId: connection.requester_id };
}

export function canAfford(
  balance: number,
  amount: number
): { ok: true } | { ok: false; error: string } {
  if (amount < 0) return { ok: false, error: "Valor de Testacoins inválido." };
  if (amount === 0) return { ok: true };
  if (balance < amount) {
    return {
      ok: false,
      error: `Saldo insuficiente de Testacoins (${balance} < ${amount}). Acumule créditos concluindo trocas ou combine um valor menor no acordo.`,
    };
  }
  return { ok: true };
}

export type SettlementResult =
  | {
      ok: true;
      profiles: Profile[];
      ledger: TestacoinLedgerEntry[];
      amount: number;
    }
  | { ok: false; error: string };

/**
 * Transfere o valor acordado e registrado na conexão — somente na conclusão.
 * Idempotente por connection_id. Não usa horas/relógio.
 */
export function settleTestacoinsOnCompletion(input: {
  profiles: Profile[];
  ledger: TestacoinLedgerEntry[];
  connection: Connection;
  post: Post;
}): SettlementResult {
  const { connection, post } = input;
  const amount = normalizeAgreedTestacoins(connection.testacoins_amount);

  if (connection.status !== "concluida") {
    return { ok: false, error: "Só é possível creditar Testacoins em troca concluída." };
  }

  if (amount === 0) {
    return { ok: true, profiles: input.profiles, ledger: input.ledger, amount: 0 };
  }

  const already = input.ledger.some(
    (e) => e.connection_id === connection.id && e.entry_type === "credito"
  );
  if (already) {
    return { ok: true, profiles: input.profiles, ledger: input.ledger, amount: 0 };
  }

  const { payerId, payeeId } = partiesForSettlement(post, connection);
  const payer = input.profiles.find((p) => p.id === payerId);
  const payee = input.profiles.find((p) => p.id === payeeId);
  if (!payer || !payee) {
    return { ok: false, error: "Partes da troca não encontradas para liquidar Testacoins." };
  }

  const afford = canAfford(payer.testacoins_balance, amount);
  if (!afford.ok) return afford;

  const payerAfter = payer.testacoins_balance - amount;
  const payeeAfter = payee.testacoins_balance + amount;
  const now = new Date().toISOString();

  const debit: TestacoinLedgerEntry = {
    id: `tc-deb-${connection.id}`,
    profile_id: payerId,
    connection_id: connection.id,
    entry_type: "debito",
    amount,
    balance_after: payerAfter,
    description: ledgerDescriptionForAgreement({
      entryType: "debito",
      amount,
      postTitle: post.title,
      scopeSummary: connection.scope_summary,
    }),
    created_at: now,
  };
  const credit: TestacoinLedgerEntry = {
    id: `tc-cred-${connection.id}`,
    profile_id: payeeId,
    connection_id: connection.id,
    entry_type: "credito",
    amount,
    balance_after: payeeAfter,
    description: ledgerDescriptionForAgreement({
      entryType: "credito",
      amount,
      postTitle: post.title,
      scopeSummary: connection.scope_summary,
    }),
    created_at: now,
  };

  const profiles = input.profiles.map((p) => {
    if (p.id === payerId) return { ...p, testacoins_balance: payerAfter };
    if (p.id === payeeId) return { ...p, testacoins_balance: payeeAfter };
    return p;
  });

  return {
    ok: true,
    profiles,
    ledger: [credit, debit, ...input.ledger],
    amount,
  };
}

/** Quem precisa ter saldo para propor/resgatar uma oferta (ou para publicar/concluir uma busca). */
export function payerIdForPost(
  post: Post,
  meId: string,
  ownerId: string
): string {
  if (post.post_type === "oferta") return meId;
  return ownerId;
}
