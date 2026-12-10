"use client";

import { useState } from "react";
import { useApp } from "@/lib/app-store";
import { AUTO_RELEASE_DAYS, deliveryState, formatDateBR } from "@/lib/lifecycle";
import type { Connection } from "@/lib/types";

const DISPUTE_KINDS = [
  "A outra parte não apareceu (no-show)",
  "A entrega não aconteceu",
  "Entrega diferente do combinado",
  "Outro problema",
];

/** Garantia de entrega: as duas partes confirmam; sem resposta, libera em 7 dias; contestação trava os TC. */
export function DeliveryActions({ connection: c, meId }: { connection: Connection; meId: string }) {
  const { callRpc } = useApp();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const state = deliveryState(c, meId);

  async function confirm() {
    setBusy(true);
    const res = await callRpc("confirm_connection", { p_connection_id: c.id }, c.id);
    setMsg(
      res.ok
        ? res.data === "concluida"
          ? "Troca concluída e Testacoins liquidados."
          : "Entrega confirmada. Aguardando a outra parte."
        : res.error || "Não foi possível confirmar."
    );
    setBusy(false);
  }

  async function dispute(form: FormData) {
    const reason = `${form.get("kind")}: ${String(form.get("detail") || "").trim()}`;
    setBusy(true);
    const res = await callRpc("dispute_connection", { p_connection_id: c.id, p_reason: reason }, c.id);
    setMsg(res.ok ? "Contestação aberta. Os Testacoins ficam reservados até a moderação decidir." : res.error || "Não foi possível contestar.");
    setBusy(false);
  }

  const status =
    state.kind === "contestada"
      ? state.byMe
        ? "Você abriu uma contestação. A moderação vai analisar."
        : "A outra parte abriu uma contestação. A moderação vai analisar."
      : state.kind === "voce_confirmou"
        ? `Você confirmou. Se a outra parte não responder, conclui automaticamente${
            state.autoReleaseAt ? ` em ${formatDateBR(state.autoReleaseAt)}` : ""
          }.`
        : state.kind === "outro_confirmou"
          ? `A outra parte confirmou a entrega. Confirme ou conteste${
              state.autoReleaseAt ? ` até ${formatDateBR(state.autoReleaseAt)}` : ""
            }.`
          : `Quando a entrega acontecer, as duas partes confirmam. Sem resposta, conclui em ${AUTO_RELEASE_DAYS} dias após a 1ª confirmação.`;

  return (
    <div className="w-full space-y-2" aria-label="Garantia de entrega">
      <p className="text-xs rounded-xl border border-emerald-100 bg-emerald-50/70 px-3 py-2 text-emerald-950">
        <strong>Garantia de entrega:</strong> {status}
      </p>
      {state.kind !== "contestada" ? (
        <div className="flex flex-wrap gap-2">
          {state.kind !== "voce_confirmou" ? (
            <button type="button" className="btn-primary text-sm py-2" disabled={busy} onClick={confirm}>
              Confirmar entrega
            </button>
          ) : null}
          <details className="text-xs text-ink/70">
            <summary className="cursor-pointer font-semibold py-2">Contestar</summary>
            <form
              className="mt-2 flex flex-wrap gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                void dispute(new FormData(e.currentTarget));
              }}
            >
              <select name="kind" className="field text-xs py-1.5 w-auto" aria-label="Tipo de problema">
                {DISPUTE_KINDS.map((k) => (
                  <option key={k}>{k}</option>
                ))}
              </select>
              <input
                name="detail"
                required
                minLength={10}
                className="field text-xs py-1.5"
                placeholder="O que aconteceu? (data, horário, combinados)"
              />
              <button type="submit" className="btn-secondary text-xs py-1.5" disabled={busy}>
                Enviar contestação
              </button>
            </form>
          </details>
        </div>
      ) : null}
      {msg ? <p className="text-xs font-semibold text-emerald-800">{msg}</p> : null}
    </div>
  );
}
