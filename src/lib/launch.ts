import { getBrowserClient } from "@/lib/supabase/auth";

/** Vagas de Membro Fundador (espelha app_settings.founder_slots). */
export const FOUNDER_SLOTS = 100;
/** Indicados verificados para virar Embaixador (espelha app_settings.referral_needed). */
export const REFERRAL_NEEDED = 3;
/** TestaCoins da recompensa de indicação (espelha app_settings.referral_reward). */
export const REFERRAL_REWARD = 15;
/** Provas com nota ≥ 4 para o selo "Pronto para orçamento". */
export const READY_FOR_QUOTE_MIN_PROOFS = 3;

export type ValueSummary = {
  recebido_brl: number;
  entregue_brl: number;
  trocas_recebidas: number;
  trocas_entregues: number;
};

export type PublicBadges = {
  founder_number: number | null;
  embaixador: boolean;
  pronto_orcamento: boolean;
};

const BRL = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });

export function formatBRL(value: number): string {
  return BRL.format(Math.round(value)).replace(/ /g, " ");
}

/** "1.250,50", "R$ 800", "800" → número; vazio ou inválido → null. */
export function parseBRL(input: string): number | null {
  const clean = input.replace(/[R$\s]/g, "");
  if (!clean) return null;
  const normalized = clean.includes(",") ? clean.replace(/\./g, "").replace(",", ".") : clean.replace(/\.(?=\d{3}\b)/g, "");
  const n = Number(normalized);
  if (!Number.isFinite(n) || n < 0 || n > 100000) return null;
  return Math.round(n * 100) / 100;
}

export function foundersLeft(status: { slots: number; taken: number } | null): number {
  if (!status) return FOUNDER_SLOTS;
  return Math.max(0, status.slots - status.taken);
}

export function isReadyForQuote(p: { verification_status: string; reputation_count: number; reputation_avg: number }): boolean {
  return p.verification_status === "verificado" && p.reputation_count >= READY_FOR_QUOTE_MIN_PROOFS && p.reputation_avg >= 4;
}

/** RPC do Supabase no navegador; null no modo demo ou se a migration 017 ainda não rodou. */
export async function launchRpc<T>(name: string, args?: Record<string, unknown>): Promise<T | null> {
  const client = getBrowserClient();
  if (!client) return null;
  const { data, error } = await client.rpc(name, args);
  return error ? null : ((data as T | null) ?? null);
}
