import { actorFromProfile, canActAsMember } from "@/lib/access";
import type { Connection, ConnectionStatus, Profile } from "@/lib/types";

export type TransitionResult =
  | { ok: true; connection: Connection }
  | { ok: false; error: string };

/**
 * Regras de transição (espelha RLS): só dono aceita/recusa; solicitante cancela; partes concluem.
 */
export function applyConnectionTransition(
  connection: Connection,
  nextStatus: ConnectionStatus,
  actorId: string,
  profiles: Profile[],
  agreedContact?: string
): TransitionResult {
  if (nextStatus === "aceita" || nextStatus === "recusada") {
    if (actorId !== connection.owner_id || connection.status !== "pendente") {
      return { ok: false, error: "Somente o dono do post pode aceitar ou recusar." };
    }
  } else if (nextStatus === "cancelada") {
    if (actorId !== connection.requester_id || connection.status !== "pendente") {
      return { ok: false, error: "Somente o solicitante pode cancelar." };
    }
  } else if (nextStatus === "concluida") {
    if (
      connection.status !== "aceita" ||
      (actorId !== connection.owner_id && actorId !== connection.requester_id)
    ) {
      return { ok: false, error: "Somente as partes podem concluir uma troca aceita." };
    }
  } else if (nextStatus === "pendente") {
    return { ok: false, error: "Transição inválida." };
  } else {
    return { ok: false, error: "Transição inválida." };
  }

  const actor = actorFromProfile(profiles.find((p) => p.id === actorId));
  const eligible = canActAsMember(actor);
  if (!eligible.ok) return eligible;

  const owner = profiles.find((p) => p.id === connection.owner_id);
  const requester = profiles.find((p) => p.id === connection.requester_id);
  const next: Connection = { ...connection, status: nextStatus };

  if (nextStatus === "aceita") {
    next.accepted_at = new Date().toISOString();
    next.agreed_contact =
      agreedContact ||
      [owner?.contact_channel, requester?.contact_channel].filter(Boolean).join(" · ") ||
      "Canal combinado entre as partes";
  }
  if (nextStatus === "recusada" || nextStatus === "cancelada") {
    next.agreed_contact = null;
  }
  if (nextStatus === "concluida") {
    next.completed_at = new Date().toISOString();
  }

  return { ok: true, connection: next };
}
