import type {
  AccountRole,
  Connection,
  ExchangeSide,
  Post,
  PostType,
  Profile,
  ReportTargetType,
} from "@/lib/types";

export type { ExchangeSide };

export type Actor = {
  id: string | null;
  role: AccountRole | null;
  suspended: boolean;
  termsAccepted: boolean;
  verified: boolean;
};

export type Decision = { ok: true } | { ok: false; error: string };

export const ADMIN_REAUTH_TTL_MS = 15 * 60 * 1000;
export const ADMIN_REAUTH_PHRASE = "CONFIRMAR MODERAÇÃO";

export const EXCHANGE_SIDE_LABEL: Record<ExchangeSide, string> = {
  contratante: "Você como Contratante",
  contratado: "Você como Contratado",
};

function deny(error: string): Decision {
  return { ok: false, error };
}

export function accountRole(profile: Profile | null | undefined): AccountRole {
  return profile?.role === "admin" ? "admin" : "member";
}

export function actorFromProfile(profile: Profile | null | undefined): Actor {
  if (!profile) {
    return {
      id: null,
      role: null,
      suspended: false,
      termsAccepted: false,
      verified: false,
    };
  }
  return {
    id: profile.id,
    role: accountRole(profile),
    suspended: Boolean(profile.suspended_at),
    termsAccepted: Boolean(profile.terms_accepted_at),
    verified: profile.verification_status === "verificado",
  };
}

/** Oferta: quem publica executa. Busca: quem publica demanda. */
export function exchangeSideForNewPost(postType: PostType): ExchangeSide {
  return postType === "oferta" ? "contratado" : "contratante";
}

export function exchangeSideOnConnection(
  post: Pick<Post, "post_type" | "author_id">,
  connection: Pick<Connection, "owner_id" | "requester_id">,
  actorId: string
): ExchangeSide | null {
  const isOwner = actorId === connection.owner_id;
  const isRequester = actorId === connection.requester_id;
  if (!isOwner && !isRequester) return null;
  if (post.author_id !== connection.owner_id) return null;
  if (post.post_type === "oferta") return isOwner ? "contratado" : "contratante";
  return isOwner ? "contratante" : "contratado";
}

export function canActAsMember(actor: Actor): Decision {
  if (!actor.id) return deny("Entre para continuar.");
  if (actor.suspended) return deny("Conta suspensa. Esta ação está bloqueada.");
  if (!actor.termsAccepted) return deny("Aceite os termos para continuar.");
  if (!actor.verified) return deny("Perfil verificado é necessário para esta ação.");
  return { ok: true };
}

/** Rascunho enquanto a verificação não sai: precisa só de conta ativa e termos aceitos. */
export function canSaveDraft(actor: Actor): boolean {
  return Boolean(actor.id) && !actor.suspended && actor.termsAccepted && !actor.verified;
}

export function canPublish(actor: Actor): Decision {
  return canActAsMember(actor);
}

export function canPropose(actor: Actor, post: Pick<Post, "author_id" | "is_active">): Decision {
  const gate = canActAsMember(actor);
  if (!gate.ok) return gate;
  if (!post.is_active) return deny("Esta publicação não está ativa.");
  if (post.author_id === actor.id) return deny("Você não pode conectar no próprio post.");
  return { ok: true };
}

export function canEditOwnPost(actor: Actor, post: Pick<Post, "author_id">): Decision {
  const gate = canActAsMember(actor);
  if (!gate.ok) return gate;
  if (post.author_id !== actor.id) {
    return deny("Somente quem publicou pode editar esta oportunidade.");
  }
  return { ok: true };
}

export function canFileReport(actor: Actor): Decision {
  if (!actor.id) return deny("Entre para denunciar.");
  if (actor.suspended) return deny("Conta suspensa. Esta ação está bloqueada.");
  if (!actor.termsAccepted) return deny("Aceite os termos para denunciar.");
  return { ok: true };
}

export function canReviewTarget(
  actorId: string,
  targetType: ReportTargetType,
  targetAuthorId: string | null
): Decision {
  if (targetAuthorId && targetAuthorId === actorId) {
    return deny("Denuncie conteúdo de outra pessoa.");
  }
  if (!targetType) return deny("Alvo inválido.");
  return { ok: true };
}

/** Contato só para as partes, e só depois do aceite. */
export function visibleAgreedContact(
  actorId: string | null,
  connection: Pick<Connection, "owner_id" | "requester_id" | "status" | "agreed_contact">
): string | null {
  if (!actorId) return null;
  const party = actorId === connection.owner_id || actorId === connection.requester_id;
  if (!party) return null;
  if (connection.status !== "aceita" && connection.status !== "concluida") return null;
  return connection.agreed_contact;
}

export function isAdminReauthFresh(reauthUntil: string | null | undefined, now = Date.now()): boolean {
  if (!reauthUntil) return false;
  const expires = Date.parse(reauthUntil);
  return Number.isFinite(expires) && expires > now;
}

export function canModerate(
  actor: Actor,
  reauthUntil: string | null | undefined,
  now = Date.now()
): Decision {
  if (!actor.id || actor.role !== "admin") {
    return deny("Somente a moderação pode executar esta ação.");
  }
  if (actor.suspended) return deny("Conta de moderação suspensa.");
  if (!isAdminReauthFresh(reauthUntil, now)) {
    return deny("Confirme a sessão de moderação antes desta ação.");
  }
  return { ok: true };
}

export function canAssignRole(
  actor: Actor,
  targetId: string,
  reauthUntil: string | null | undefined,
  now = Date.now()
): Decision {
  const gate = canModerate(actor, reauthUntil, now);
  if (!gate.ok) return gate;
  if (targetId === actor.id) {
    return deny("A moderação não altera o próprio papel por esta ação.");
  }
  return { ok: true };
}

/**
 * Patch que um membro pode aplicar em si.
 * Ignora role, suspensão, saldo, reputação e verificação já concedida.
 */
export function sanitizeOwnProfilePatch(
  patch: Partial<Profile>,
  current: Profile
): Partial<Profile> {
  const next: Partial<Profile> = {};
  if (typeof patch.full_name === "string") next.full_name = patch.full_name;
  if (typeof patch.city === "string" || patch.city === null) next.city = patch.city;
  if (typeof patch.state_uf === "string" || patch.state_uf === null) next.state_uf = patch.state_uf;
  if (typeof patch.bio === "string" || patch.bio === null) next.bio = patch.bio;
  if (typeof patch.contact_channel === "string" || patch.contact_channel === null) {
    next.contact_channel = patch.contact_channel;
  }
  if (typeof patch.avatar_url === "string" || patch.avatar_url === null) next.avatar_url = patch.avatar_url;
  if (
    patch.acting_type === "oferecer" ||
    patch.acting_type === "procurar" ||
    patch.acting_type === "ambos"
  ) {
    next.acting_type = patch.acting_type;
  }
  if (typeof patch.terms_accepted_at === "string" || patch.terms_accepted_at === null) {
    next.terms_accepted_at = patch.terms_accepted_at;
  }
  if (patch.verification_status === "pendente" || patch.verification_status === "nao_enviado") {
    if (current.verification_status !== "verificado") {
      next.verification_status = patch.verification_status;
    }
  }
  return next;
}
