import type { Connection, Profile, Review } from "@/lib/types";

export type PublicProof = {
  id: string;
  title: string;
  category: string;
  scope: string;
  testacoins: number;
  completed_at: string | null;
  provider: { id: string; full_name: string; verified: boolean; reputation_avg: number; reputation_count: number };
  client_name: string;
  review: { rating: number; comment: string; open_to_hire: boolean } | null;
};

/** Mesmo formato da RPC public_proof, montado a partir do estado local (modo demonstração). */
export function proofFromState(
  connection: Connection | undefined,
  profiles: Profile[],
  reviews: Review[]
): PublicProof | null {
  if (!connection || connection.status !== "concluida" || !connection.post) return null;
  const providerId = connection.post.post_type === "oferta" ? connection.owner_id : connection.requester_id;
  const clientId = providerId === connection.owner_id ? connection.requester_id : connection.owner_id;
  const provider = profiles.find((p) => p.id === providerId);
  if (!provider || provider.suspended_at) return null;
  const review = reviews.find((r) => r.connection_id === connection.id && r.reviewee_id === providerId && !r.is_hidden);
  return {
    id: connection.id,
    title: connection.post.title,
    category: connection.post.category,
    scope: connection.scope_summary,
    testacoins: connection.testacoins_amount,
    completed_at: connection.completed_at,
    provider: {
      id: provider.id,
      full_name: provider.full_name,
      verified: provider.verification_status === "verificado",
      reputation_avg: Number(provider.reputation_avg) || 0,
      reputation_count: provider.reputation_count,
    },
    client_name: profiles.find((p) => p.id === clientId)?.full_name || "Membro",
    review: review
      ? { rating: review.rating, comment: review.comment, open_to_hire: review.interest_in_job_or_partnership }
      : null,
  };
}
