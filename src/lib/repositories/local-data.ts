import {
  actorFromProfile,
  canActAsMember,
  canAssignRole,
  canEditOwnPost,
  canFileReport,
  canModerate,
  canPropose,
  canPublish,
  canReviewTarget,
} from "@/lib/access";
import type { AppDataState } from "@/lib/repositories/types";
import type {
  AccountRole,
  AuditLogEntry,
  Connection,
  DynamicKind,
  FormatType,
  ModerationReport,
  Post,
  PostType,
  Profile,
  ReportTargetType,
  Review,
  VerificationStatus,
} from "@/lib/types";
import { applyConnectionTransition } from "@/lib/connections";
import { checkReciprocityGate } from "@/lib/reciprocity";
import { hoursToTestacoins, TESTACOINS_PER_HOUR } from "@/lib/pricing";
import {
  canAfford,
  normalizeAgreedTestacoins,
  partiesForSettlement,
  settleTestacoinsOnCompletion,
} from "@/lib/testacoins";

export function upsertProfile(state: AppDataState, profile: Profile): AppDataState {
  const idx = state.profiles.findIndex((p) => p.id === profile.id);
  const profiles =
    idx >= 0
      ? state.profiles.map((p, i) => (i === idx ? { ...p, ...profile } : p))
      : [profile, ...state.profiles];
  return { ...state, profiles };
}

export function createPostInState(
  state: AppDataState,
  authorId: string,
  input: {
    title: string;
    post_type: PostType;
    category: string;
    tags: string[];
    description: string;
    format: FormatType;
    availability?: string;
    city?: string;
    state_uf?: string;
    testacoins_amount?: number;
    validation_what_to_test?: string | null;
    validation_where_fails?: string | null;
    validation_expected_return?: string | null;
    is_growth_contribution?: boolean;
    dynamic_kind?: DynamicKind;
    available_now?: boolean;
    estimated_hours?: number | null;
    urgent_window?: boolean;
    urgent_window_hours?: number | null;
    reverse_auction?: boolean;
    valor_referencia_brl?: number | null;
  }
): AppDataState {
  const author = state.profiles.find((p) => p.id === authorId);
  const gate = canPublish(actorFromProfile(author));
  if (!gate.ok) return state;

  const kind: DynamicKind =
    input.dynamic_kind === "relampago" || input.dynamic_kind === "desafio"
      ? input.dynamic_kind
      : "padrao";
  const post: Post = {
    id: `post-${crypto.randomUUID()}`,
    author_id: authorId,
    title: input.title,
    post_type: input.post_type,
    category: input.category,
    tags: input.tags,
    description: input.description,
    format: input.format,
    availability: input.availability || null,
    city: input.city || null,
    state_uf: input.state_uf || null,
    testacoins_amount:
      input.post_type === "busca"
        ? 0
        : input.estimated_hours != null
          ? hoursToTestacoins(input.estimated_hours)
          : normalizeAgreedTestacoins(input.testacoins_amount),
    estimated_hours:
      input.post_type === "oferta"
        ? input.estimated_hours ??
          (normalizeAgreedTestacoins(input.testacoins_amount) > 0
            ? normalizeAgreedTestacoins(input.testacoins_amount) / TESTACOINS_PER_HOUR
            : null)
        : null,
    urgent_window: Boolean(input.urgent_window),
    urgent_window_hours:
      input.urgent_window && input.urgent_window_hours
        ? Math.max(1, Math.floor(input.urgent_window_hours))
        : null,
    reverse_auction: input.post_type === "busca" ? Boolean(input.reverse_auction) : false,
    valor_referencia_brl: input.valor_referencia_brl ?? null,
    validation_what_to_test: input.validation_what_to_test?.trim() || null,
    validation_where_fails: input.validation_where_fails?.trim() || null,
    validation_expected_return: input.validation_expected_return?.trim() || null,
    is_growth_contribution: Boolean(input.is_growth_contribution),
    dynamic_kind: kind,
    available_now: Boolean(input.available_now),
    terms_accepted: true,
    is_active: true,
    created_at: new Date().toISOString(),
  };
  return { ...state, posts: [post, ...state.posts] };
}

export function updatePostInState(
  state: AppDataState,
  postId: string,
  patch: Partial<Post>
): AppDataState {
  return {
    ...state,
    posts: state.posts.map((p) => (p.id === postId ? { ...p, ...patch } : p)),
  };
}

export function deletePostInState(state: AppDataState, postId: string): AppDataState {
  return {
    ...state,
    posts: state.posts.map((p) =>
      p.id === postId ? { ...p, is_active: false } : p
    ),
  };
}

export function patchOwnPostInState(
  state: AppDataState,
  actorId: string,
  postId: string,
  patch: Partial<Post>
): { state: AppDataState; error?: string } {
  const post = state.posts.find((p) => p.id === postId);
  if (!post) return { state, error: "Publicação não encontrada." };
  const actor = actorFromProfile(state.profiles.find((p) => p.id === actorId));
  const gate = canEditOwnPost(actor, post);
  if (!gate.ok) return { state, error: gate.error };

  const safe: Partial<Post> = {};
  if (typeof patch.title === "string") safe.title = patch.title;
  if (typeof patch.description === "string") safe.description = patch.description;
  if (typeof patch.category === "string") safe.category = patch.category;
  if (Array.isArray(patch.tags)) safe.tags = patch.tags.map(String).slice(0, 8);
  if (typeof patch.is_active === "boolean") safe.is_active = patch.is_active;
  if (typeof patch.available_now === "boolean") safe.available_now = patch.available_now;
  return { state: updatePostInState(state, postId, safe) };
}

export function createConnectionInState(
  state: AppDataState,
  input: {
    post: Post;
    requesterId: string;
    message: string;
    scope_summary: string;
    testacoins_amount?: number;
    estimated_hours?: number | null;
  }
): { state: AppDataState; error?: string; connection?: Connection } {
  const requester = state.profiles.find((p) => p.id === input.requesterId);
  const propose = canPropose(actorFromProfile(requester), input.post);
  if (!propose.ok) return { state, error: propose.error };
  const exists = state.connections.some(
    (c) => c.post_id === input.post.id && c.requester_id === input.requesterId
  );
  if (exists) return { state, error: "Você já propôs conexão neste post." };

  const amount = normalizeAgreedTestacoins(
    input.testacoins_amount ?? input.post.testacoins_amount ?? 0
  );

  // Reciprocidade: após 1.ª entrega concluída, exigimos oferta ativa antes de consumir TC
  const reciprocity = checkReciprocityGate({
    userId: input.requesterId,
    posts: state.posts,
    connections: state.connections,
    targetPost: input.post,
  });
  if (!reciprocity.ok) {
    return { state, error: reciprocity.error };
  }

  // Aviso/bloqueio antecipado: quem resgata oferta precisa ter saldo
  if (input.post.post_type === "oferta" && amount > 0) {
    const requester = state.profiles.find((p) => p.id === input.requesterId);
    const afford = canAfford(requester?.testacoins_balance ?? 0, amount);
    if (!afford.ok) return { state, error: afford.error };
  }

  const connection: Connection = {
    id: `conn-${crypto.randomUUID()}`,
    post_id: input.post.id,
    requester_id: input.requesterId,
    owner_id: input.post.author_id,
    status: "pendente",
    message: input.message,
    scope_summary: input.scope_summary,
    agreed_contact: null,
    testacoins_amount: amount,
    estimated_hours:
      input.estimated_hours ??
      (input.post.post_type === "oferta" && amount > 0 ? amount / TESTACOINS_PER_HOUR : null),
    terms_accepted: true,
    created_at: new Date().toISOString(),
    accepted_at: null,
    completed_at: null,
  };
  return {
    state: { ...state, connections: [connection, ...state.connections] },
    connection,
  };
}

export function transitionConnectionInState(
  state: AppDataState,
  connectionId: string,
  nextStatus: Connection["status"],
  actorId: string,
  agreedContact?: string
): { state: AppDataState; error?: string; connection?: Connection } {
  const current = state.connections.find((c) => c.id === connectionId);
  if (!current) return { state, error: "Conexão não encontrada." };
  const result = applyConnectionTransition(
    current,
    nextStatus,
    actorId,
    state.profiles,
    agreedContact
  );
  if (!result.ok) return { state, error: result.error };

  let nextState: AppDataState = {
    ...state,
    connections: state.connections.map((c) =>
      c.id === connectionId ? result.connection : c
    ),
  };

  if (nextStatus === "concluida") {
    const post = state.posts.find((p) => p.id === result.connection.post_id);
    if (!post) return { state, error: "Post da conexão não encontrado." };

    // Pré-checagem de saldo antes de marcar concluída
    const amount = result.connection.testacoins_amount || 0;
    if (amount > 0) {
      const { payerId } = partiesForSettlement(post, result.connection);
      const payer = state.profiles.find((p) => p.id === payerId);
      const afford = canAfford(payer?.testacoins_balance ?? 0, amount);
      if (!afford.ok) return { state, error: afford.error };
    }

    const settled = settleTestacoinsOnCompletion({
      profiles: nextState.profiles,
      ledger: nextState.testacoinLedger || [],
      connection: result.connection,
      post,
    });
    if (!settled.ok) return { state, error: settled.error };
    nextState = {
      ...nextState,
      profiles: settled.profiles,
      testacoinLedger: settled.ledger,
    };
  }

  return {
    state: nextState,
    connection: result.connection,
  };
}

export function createReviewInState(
  state: AppDataState,
  input: {
    connection_id: string;
    reviewer_id: string;
    reviewee_id: string;
    rating: number;
    comment: string;
    had_voluntary_gratification: boolean;
    interest_in_job_or_partnership: boolean;
  }
): { state: AppDataState; error?: string; review?: Review } {
  const connection = state.connections.find((c) => c.id === input.connection_id);
  if (!connection || connection.status !== "concluida") {
    return { state, error: "Só é possível avaliar uma troca concluída." };
  }
  const isParty =
    input.reviewer_id === connection.requester_id ||
    input.reviewer_id === connection.owner_id;
  if (!isParty) return { state, error: "Somente as partes desta troca podem avaliar." };
  const counterpart =
    input.reviewer_id === connection.requester_id
      ? connection.owner_id
      : connection.requester_id;
  if (input.reviewee_id !== counterpart) {
    return { state, error: "A avaliação precisa ser da outra parte desta troca." };
  }
  const reviewer = actorFromProfile(state.profiles.find((p) => p.id === input.reviewer_id));
  const eligible = canActAsMember(reviewer);
  if (!eligible.ok) return { state, error: eligible.error };

  const dup = state.reviews.some(
    (r) =>
      r.connection_id === input.connection_id && r.reviewer_id === input.reviewer_id
  );
  if (dup) return { state, error: "Você já avaliou esta troca." };

  const review: Review = {
    id: `rev-${crypto.randomUUID()}`,
    connection_id: input.connection_id,
    reviewer_id: input.reviewer_id,
    reviewee_id: input.reviewee_id,
    rating: input.rating,
    comment: input.comment,
    had_voluntary_gratification: input.had_voluntary_gratification,
    interest_in_job_or_partnership: input.interest_in_job_or_partnership,
    created_at: new Date().toISOString(),
  };

  const reviews = [review, ...state.reviews];
  const mine = reviews.filter((r) => r.reviewee_id === input.reviewee_id);
  const avg = mine.reduce((acc, r) => acc + r.rating, 0) / Math.max(mine.length, 1);

  return {
    state: {
      ...state,
      reviews,
      profiles: state.profiles.map((p) =>
        p.id === input.reviewee_id
          ? {
              ...p,
              reputation_avg: Math.round(avg * 100) / 100,
              reputation_count: mine.length,
            }
          : p
      ),
    },
    review,
  };
}

function pushAudit(
  state: AppDataState,
  entry: Omit<AuditLogEntry, "id" | "created_at">
): AuditLogEntry[] {
  const row: AuditLogEntry = {
    ...entry,
    id: `audit-${crypto.randomUUID()}`,
    created_at: new Date().toISOString(),
  };
  return [row, ...(state.auditLog || [])];
}

export function fileReportInState(
  state: AppDataState,
  reporterId: string,
  input: { target_type: ReportTargetType; target_id: string; reason: string }
): { state: AppDataState; error?: string; report?: ModerationReport } {
  const actor = actorFromProfile(state.profiles.find((p) => p.id === reporterId));
  const gate = canFileReport(actor);
  if (!gate.ok) return { state, error: gate.error };
  const reason = input.reason.trim();
  if (reason.length < 8) return { state, error: "Descreva a denúncia com pelo menos 8 caracteres." };

  let targetAuthorId: string | null = null;
  if (input.target_type === "post") {
    const post = state.posts.find((p) => p.id === input.target_id);
    if (!post) return { state, error: "Publicação não encontrada." };
    targetAuthorId = post.author_id;
  } else if (input.target_type === "profile") {
    const profile = state.profiles.find((p) => p.id === input.target_id);
    if (!profile) return { state, error: "Perfil não encontrado." };
    targetAuthorId = profile.id;
  } else if (input.target_type === "review") {
    const review = state.reviews.find((r) => r.id === input.target_id);
    if (!review) return { state, error: "Avaliação não encontrada." };
    targetAuthorId = review.reviewer_id;
  } else {
    return { state, error: "Alvo inválido." };
  }

  const targetGate = canReviewTarget(reporterId, input.target_type, targetAuthorId);
  if (!targetGate.ok) return { state, error: targetGate.error };

  const open = (state.reports || []).some(
    (r) =>
      r.status === "aberta" &&
      r.reporter_id === reporterId &&
      r.target_type === input.target_type &&
      r.target_id === input.target_id
  );
  if (open) return { state, error: "Você já tem uma denúncia aberta para este alvo." };

  const report: ModerationReport = {
    id: `report-${crypto.randomUUID()}`,
    reporter_id: reporterId,
    target_type: input.target_type,
    target_id: input.target_id,
    reason,
    status: "aberta",
    created_at: new Date().toISOString(),
    resolved_at: null,
    resolved_by: null,
  };
  return { state: { ...state, reports: [report, ...(state.reports || [])] }, report };
}

export type AdminAction =
  | { type: "suspend"; targetId: string; reason: string }
  | { type: "reactivate"; targetId: string; reason: string }
  | { type: "hide_post"; targetId: string; reason: string }
  | { type: "restore_post"; targetId: string; reason: string }
  | { type: "hide_review"; targetId: string; reason: string }
  | { type: "set_verification"; targetId: string; status: Extract<VerificationStatus, "verificado" | "rejeitado">; reason: string }
  | { type: "set_role"; targetId: string; role: AccountRole; reason: string }
  | { type: "resolve_report"; targetId: string; reason: string };

export function applyAdminAction(
  state: AppDataState,
  actorId: string,
  action: AdminAction
): { state: AppDataState; error?: string } {
  const actor = actorFromProfile(state.profiles.find((p) => p.id === actorId));
  const reason = action.reason.trim();
  if (reason.length < 8) return { state, error: "Informe o motivo com pelo menos 8 caracteres." };

  if (action.type === "set_role") {
    const gate = canAssignRole(actor, action.targetId, state.adminReauthUntil);
    if (!gate.ok) return { state, error: gate.error };
  } else {
    const gate = canModerate(actor, state.adminReauthUntil);
    if (!gate.ok) return { state, error: gate.error };
    if (
      (action.type === "suspend" || action.type === "reactivate" || action.type === "set_verification") &&
      action.targetId === actorId
    ) {
      return { state, error: "A moderação não aplica esta ação na própria conta." };
    }
  }

  let next = state;
  if (action.type === "suspend" || action.type === "reactivate" || action.type === "set_role" || action.type === "set_verification") {
    const target = state.profiles.find((p) => p.id === action.targetId);
    if (!target) return { state, error: "Perfil não encontrado." };
    next = {
      ...state,
      profiles: state.profiles.map((p) => {
        if (p.id !== action.targetId) return p;
        if (action.type === "suspend") {
          return { ...p, suspended_at: new Date().toISOString(), suspension_reason: reason };
        }
        if (action.type === "reactivate") {
          return { ...p, suspended_at: null, suspension_reason: null };
        }
        if (action.type === "set_role") return { ...p, role: action.role };
        return { ...p, verification_status: action.status };
      }),
    };
  } else if (action.type === "hide_post" || action.type === "restore_post") {
    const post = state.posts.find((p) => p.id === action.targetId);
    if (!post) return { state, error: "Publicação não encontrada." };
    next = updatePostInState(state, action.targetId, {
      is_active: action.type === "restore_post",
    });
  } else if (action.type === "hide_review") {
    const review = state.reviews.find((r) => r.id === action.targetId);
    if (!review) return { state, error: "Avaliação não encontrada." };
    next = {
      ...state,
      reviews: state.reviews.map((r) =>
        r.id === action.targetId ? { ...r, is_hidden: true } : r
      ),
    };
  } else if (action.type === "resolve_report") {
    const report = (state.reports || []).find((r) => r.id === action.targetId);
    if (!report) return { state, error: "Denúncia não encontrada." };
    next = {
      ...state,
      reports: state.reports.map((r) =>
        r.id === action.targetId
          ? {
              ...r,
              status: "resolvida",
              resolved_at: new Date().toISOString(),
              resolved_by: actorId,
            }
          : r
      ),
    };
  }

  return {
    state: {
      ...next,
      auditLog: pushAudit(next, {
        actor_id: actorId,
        action: action.type,
        target_type: action.type.includes("post")
          ? "post"
          : action.type.includes("review")
            ? "review"
            : action.type.includes("report")
              ? "report"
              : "profile",
        target_id: action.targetId,
        reason,
      }),
    },
  };
}
