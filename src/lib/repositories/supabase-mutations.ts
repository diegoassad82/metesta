import type { SupabaseClient } from "@supabase/supabase-js";
import type { AdminAction } from "@/lib/repositories/local-data";
import type { Connection, ConnectionStatus, ModerationReport, Post, Profile, Review } from "@/lib/types";

/**
 * Escritas granulares no Supabase. Cada chamada roda com o JWT da sessão do
 * cliente, então as RLS/triggers das migrations 001–008 são a autoridade final.
 * TestaCoins nunca são gravados pelo cliente: o trigger settle_testacoins_on_complete liquida.
 */
export type RemoteOp =
  | { kind: "insert_post"; post: Post }
  | { kind: "update_post"; postId: string; patch: Partial<Post> }
  | { kind: "insert_connection"; connection: Connection }
  | { kind: "transition_connection"; id: string; status: ConnectionStatus; agreed_contact: string | null }
  | { kind: "insert_review"; review: Review }
  | { kind: "update_profile"; profileId: string; patch: Partial<Profile> }
  | { kind: "insert_report"; report: ModerationReport }
  | { kind: "admin"; action: AdminAction };

export type RemoteResult = { ok: true; id?: string } | { ok: false; error: string };

const PROFILE_PUBLIC_COLUMNS = [
  "full_name",
  "city",
  "state_uf",
  "bio",
  "acting_type",
  "avatar_url",
  "verification_status",
] as const;

const POST_PATCH_COLUMNS = ["title", "description", "category", "tags", "is_active", "available_now"] as const;

function pick<T extends object>(src: T, keys: readonly string[]): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const k of keys) {
    if (k in src && (src as Record<string, unknown>)[k] !== undefined) {
      out[k] = (src as Record<string, unknown>)[k];
    }
  }
  return out;
}

export function postInsertRow(post: Post) {
  return {
    author_id: post.author_id,
    title: post.title,
    post_type: post.post_type,
    category: post.category,
    tags: post.tags,
    description: post.description,
    format: post.format,
    availability: post.availability,
    city: post.city,
    state_uf: post.state_uf,
    testacoins_amount: post.testacoins_amount,
    estimated_hours: post.estimated_hours ?? null,
    urgent_window: Boolean(post.urgent_window),
    urgent_window_hours: post.urgent_window_hours ?? null,
    reverse_auction: Boolean(post.reverse_auction),
    validation_what_to_test: post.validation_what_to_test,
    validation_where_fails: post.validation_where_fails,
    validation_expected_return: post.validation_expected_return,
    is_growth_contribution: post.is_growth_contribution,
    dynamic_kind: post.dynamic_kind,
    available_now: post.available_now,
    terms_accepted: true,
    // Só envia quando preenchido: a coluna vem da migration 017.
    ...(post.valor_referencia_brl != null ? { valor_referencia_brl: post.valor_referencia_brl } : {}),
    ...(post.awaiting_verification ? { awaiting_verification: true } : {}),
  };
}

export function connectionInsertRow(c: Connection) {
  return {
    post_id: c.post_id,
    requester_id: c.requester_id,
    message: c.message,
    scope_summary: c.scope_summary,
    testacoins_amount: c.testacoins_amount,
    estimated_hours: c.estimated_hours ?? null,
    terms_accepted: true,
  };
}

export function reviewInsertRow(r: Review) {
  return {
    connection_id: r.connection_id,
    reviewer_id: r.reviewer_id,
    reviewee_id: r.reviewee_id,
    rating: r.rating,
    comment: r.comment,
    had_voluntary_gratification: r.had_voluntary_gratification,
    interest_in_job_or_partnership: r.interest_in_job_or_partnership,
  };
}

/** Mapeia AdminAction para os parâmetros da RPC admin_moderate (006). */
export function adminRpcArgs(action: AdminAction) {
  const target_type = action.type.includes("post")
    ? "post"
    : action.type.includes("review")
      ? "review"
      : action.type.includes("report")
        ? "report"
        : "profile";
  return {
    p_action: action.type,
    p_target_type: target_type,
    p_target_id: action.targetId,
    p_reason: action.reason.trim(),
    p_value:
      action.type === "set_role" ? action.role : action.type === "set_verification" ? action.status : null,
  };
}

function fail(error: { message?: string } | null): RemoteResult {
  return error ? { ok: false, error: error.message || "Falha ao salvar no Supabase." } : { ok: true };
}

export async function runRemoteOp(client: SupabaseClient, op: RemoteOp): Promise<RemoteResult> {
  switch (op.kind) {
    case "insert_post": {
      const { error } = await client.from("posts").insert(postInsertRow(op.post));
      return fail(error);
    }
    case "update_post": {
      const { error } = await client
        .from("posts")
        .update(pick(op.patch, POST_PATCH_COLUMNS))
        .eq("id", op.postId);
      return fail(error);
    }
    case "insert_connection": {
      const { data, error } = await client
        .from("connections")
        .insert(connectionInsertRow(op.connection))
        .select("id")
        .single();
      return error ? fail(error) : { ok: true, id: (data as { id: string } | null)?.id };
    }
    case "transition_connection": {
      // Grant de UPDATE só em status; contato e TestaCoins ficam com os triggers.
      const { error } = await client.from("connections").update({ status: op.status }).eq("id", op.id);
      return fail(error);
    }
    case "insert_review": {
      const { error } = await client.from("reviews").insert(reviewInsertRow(op.review));
      return fail(error);
    }
    case "update_profile": {
      const pub = pick(op.patch, PROFILE_PUBLIC_COLUMNS);
      if (Object.keys(pub).length) {
        const { error } = await client.from("profiles").update(pub).eq("id", op.profileId);
        if (error) return fail(error);
      }
      if ("contact_channel" in op.patch) {
        const { error } = await client
          .from("profile_private")
          .upsert({ profile_id: op.profileId, contact_channel: op.patch.contact_channel ?? null });
        if (error) return fail(error);
      }
      return { ok: true };
    }
    case "insert_report": {
      const { error } = await client.from("moderation_reports").insert({
        reporter_id: op.report.reporter_id,
        target_type: op.report.target_type,
        target_id: op.report.target_id,
        reason: op.report.reason,
      });
      return fail(error);
    }
    case "admin": {
      const { error } = await client.rpc("admin_moderate", adminRpcArgs(op.action));
      return fail(error);
    }
  }
}
