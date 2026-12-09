import type { AppDataState } from "@/lib/repositories/types";
import type {
  Connection,
  DynamicKind,
  FormatType,
  Post,
  PostType,
  Profile,
  Review,
} from "@/lib/types";
import { applyConnectionTransition } from "@/lib/connections";
import { checkReciprocityGate } from "@/lib/reciprocity";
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
  }
): AppDataState {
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
    testacoins_amount: normalizeAgreedTestacoins(input.testacoins_amount),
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

export function createConnectionInState(
  state: AppDataState,
  input: {
    post: Post;
    requesterId: string;
    message: string;
    scope_summary: string;
    testacoins_amount?: number;
  }
): { state: AppDataState; error?: string; connection?: Connection } {
  if (input.post.author_id === input.requesterId) {
    return { state, error: "Você não pode conectar no próprio post." };
  }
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
