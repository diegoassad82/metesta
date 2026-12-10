import type { Connection, Post } from "@/lib/types";

export const VERIFICATION_SLA_HOURS = 48;
export const AUTO_RELEASE_DAYS = 7;
const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

export function verificationDeadline(submittedAt: string | null | undefined): Date | null {
  if (!submittedAt) return null;
  const t = Date.parse(submittedAt);
  return Number.isNaN(t) ? null : new Date(t + VERIFICATION_SLA_HOURS * HOUR);
}

export function isVerificationOverdue(waitingHours: number): boolean {
  return waitingHours >= VERIFICATION_SLA_HOURS;
}

export type PostLifecycle =
  | { kind: "rascunho" }
  | { kind: "ativo"; daysLeft: number | null }
  | { kind: "expirado" }
  | { kind: "inativo" };

export function postLifecycle(post: Post, now = Date.now()): PostLifecycle {
  if (post.awaiting_verification) return { kind: "rascunho" };
  if (!post.is_active) return post.expired_at ? { kind: "expirado" } : { kind: "inativo" };
  if (!post.expires_at) return { kind: "ativo", daysLeft: null };
  return { kind: "ativo", daysLeft: Math.max(0, Math.ceil((Date.parse(post.expires_at) - now) / DAY)) };
}

export type DeliveryState =
  | { kind: "aguardando_ambos" }
  | { kind: "voce_confirmou"; autoReleaseAt: Date | null }
  | { kind: "outro_confirmou"; autoReleaseAt: Date | null }
  | { kind: "contestada"; byMe: boolean };

/** Estado da garantia de entrega numa troca aceita, do ponto de vista de `meId`. */
export function deliveryState(c: Connection, meId: string): DeliveryState {
  if (c.disputed_at && !c.dispute_resolved_at) return { kind: "contestada", byMe: c.disputed_by === meId };
  const mine = meId === c.requester_id ? c.requester_confirmed_at : c.owner_confirmed_at;
  const theirs = meId === c.requester_id ? c.owner_confirmed_at : c.requester_confirmed_at;
  const start = c.confirm_requested_at ? Date.parse(c.confirm_requested_at) : NaN;
  const autoReleaseAt = Number.isNaN(start) ? null : new Date(start + AUTO_RELEASE_DAYS * DAY);
  if (mine && !theirs) return { kind: "voce_confirmou", autoReleaseAt };
  if (theirs && !mine) return { kind: "outro_confirmou", autoReleaseAt };
  return { kind: "aguardando_ambos" };
}

export function formatDateBR(d: Date | string): string {
  return new Date(d).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric" });
}

export function formatDateTimeBR(d: Date | string): string {
  return new Date(d).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
}
