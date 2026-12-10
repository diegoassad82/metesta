"use client";

import { useCallback, useEffect, useState } from "react";
import { IdentityReview } from "@/components/IdentityReview";
import { useApp } from "@/lib/app-store";
import { formatDateTimeBR, isVerificationOverdue, VERIFICATION_SLA_HOURS } from "@/lib/lifecycle";
import { getBrowserClient } from "@/lib/supabase/auth";

type QueueRow = { id: string; full_name: string; submitted_at: string | null; waiting_hours: number };
type DisputeRow = {
  id: string;
  post_title: string;
  requester_id: string;
  requester_name: string;
  owner_id: string;
  owner_name: string;
  testacoins_amount: number;
  disputed_at: string;
  disputed_by: string;
  dispute_reason: string;
  requester_confirmed_at: string | null;
  owner_confirmed_at: string | null;
};

export const REJECTION_REASONS = [
  "Documento ilegível, cortado ou com reflexo",
  "Selfie não mostra o rosto e o documento juntos",
  "Nome do documento não confere com o cadastro",
  "Documento vencido ou de tipo não aceito",
];

/** Fila de verificação (ordem de chegada, alerta de 48h) e contestações abertas. Só no modo Supabase. */
export function AdminQueues() {
  const { adminAction, callRpc } = useApp();
  const [queue, setQueue] = useState<QueueRow[]>([]);
  const [disputes, setDisputes] = useState<DisputeRow[]>([]);
  const [flash, setFlash] = useState("");

  const load = useCallback(async () => {
    const client = getBrowserClient();
    if (!client) return;
    const [q, d] = await Promise.all([client.rpc("admin_verification_queue"), client.rpc("admin_open_disputes")]);
    if (q.error || d.error) setFlash((q.error || d.error)?.message || "Falha ao carregar filas.");
    setQueue((q.data as QueueRow[]) || []);
    setDisputes((d.data as DisputeRow[]) || []);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  function decide(id: string, status: "verificado" | "rejeitado", reason: string) {
    const res = adminAction({ type: "set_verification", targetId: id, status, reason });
    setFlash(res.ok ? "Decisão registrada e e-mail enviado ao membro." : res.error || "Não foi possível registrar.");
    if (res.ok) setTimeout(() => void load(), 1500);
  }

  async function resolve(d: DisputeRow, form: FormData) {
    const outcome = String(form.get("outcome") || "");
    const reason = String(form.get("reason") || "").trim();
    const noShow = String(form.get("no_show") || "") || null;
    const res = await callRpc(
      "admin_resolve_dispute",
      { p_connection_id: d.id, p_outcome: outcome, p_reason: reason, p_no_show: noShow },
      d.id
    );
    setFlash(res.ok ? "Contestação decidida; as partes foram avisadas." : res.error || "Não foi possível decidir.");
    if (res.ok) void load();
  }

  const overdue = queue.filter((r) => isVerificationOverdue(r.waiting_hours)).length;

  return (
    <>
      {flash ? <p className="text-sm font-semibold text-emerald-800">{flash}</p> : null}
      <section className="space-y-3" aria-label="Fila de verificação">
        <h2 className="font-bold text-lg">
          Verificação pendente ({queue.length})
          {overdue ? (
            <span className="ml-2 rounded-lg bg-red-100 px-2 py-0.5 text-xs font-bold text-red-800">
              {overdue} acima de {VERIFICATION_SLA_HOURS}h
            </span>
          ) : null}
        </h2>
        <p className="text-xs text-ink/55">
          Ordem de chegada. Meta pública: decidir em até {VERIFICATION_SLA_HOURS}h. O motivo da recusa vai para o
          membro por e-mail e aparece na conta dele.
        </p>
        {queue.length ? (
          queue.map((r) => (
            <article
              key={r.id}
              className={`rounded-2xl border bg-white p-4 space-y-2 ${
                isVerificationOverdue(r.waiting_hours) ? "border-red-300" : "border-ink/10"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-semibold">{r.full_name}</p>
                <p className={`text-xs ${isVerificationOverdue(r.waiting_hours) ? "text-red-700 font-bold" : "text-ink/55"}`}>
                  {r.submitted_at ? `enviado ${formatDateTimeBR(r.submitted_at)} · ` : ""}há {r.waiting_hours}h
                </p>
              </div>
              <IdentityReview profileId={r.id} />
              <form
                className="flex flex-wrap gap-2 items-center"
                onSubmit={(e) => {
                  e.preventDefault();
                  const fd = new FormData(e.currentTarget);
                  const custom = String(fd.get("custom") || "").trim();
                  decide(r.id, "rejeitado", custom || String(fd.get("reason") || ""));
                }}
              >
                <button
                  type="button"
                  className="btn-primary text-xs"
                  onClick={() => decide(r.id, "verificado", "Documentos conferidos")}
                >
                  Aprovar
                </button>
                <select name="reason" className="field text-xs py-1.5 w-auto" aria-label="Motivo da recusa">
                  {REJECTION_REASONS.map((m) => (
                    <option key={m}>{m}</option>
                  ))}
                </select>
                <input name="custom" className="field text-xs py-1.5 w-auto" placeholder="Outro motivo (opcional)" />
                <button type="submit" className="btn-secondary text-xs">
                  Recusar
                </button>
              </form>
            </article>
          ))
        ) : (
          <p className="text-sm text-ink/50">Nenhuma solicitação pendente.</p>
        )}
      </section>

      <section className="space-y-3" aria-label="Contestações abertas">
        <h2 className="font-bold text-lg">Contestações abertas ({disputes.length})</h2>
        <p className="text-xs text-ink/55">
          Os Testacoins ficam reservados até a decisão. Marque no-show só quando a falta estiver clara; isso aparece no
          perfil público.
        </p>
        {disputes.length ? (
          disputes.map((d) => (
            <article key={d.id} className="rounded-2xl border border-amber-200 bg-white p-4 space-y-2 text-sm">
              <p className="font-semibold">
                {d.post_title} · {d.testacoins_amount} TC
              </p>
              <p className="text-ink/70">
                Aberta por <strong>{d.disputed_by === d.requester_id ? d.requester_name : d.owner_name}</strong> em{" "}
                {formatDateTimeBR(d.disputed_at)}: “{d.dispute_reason}”
              </p>
              <p className="text-xs text-ink/55">
                Confirmou entrega: {d.requester_name} {d.requester_confirmed_at ? "sim" : "não"} · {d.owner_name}{" "}
                {d.owner_confirmed_at ? "sim" : "não"}
              </p>
              <form
                className="flex flex-wrap gap-2 items-center"
                onSubmit={(e) => {
                  e.preventDefault();
                  void resolve(d, new FormData(e.currentTarget));
                }}
              >
                <select name="outcome" className="field text-xs py-1.5 w-auto" aria-label="Decisão">
                  <option value="concluir">Concluir (TC para quem entregou)</option>
                  <option value="devolver">Cancelar e devolver os TC</option>
                </select>
                <select name="no_show" className="field text-xs py-1.5 w-auto" aria-label="No-show">
                  <option value="">Sem no-show</option>
                  <option value={d.requester_id}>No-show de {d.requester_name}</option>
                  <option value={d.owner_id}>No-show de {d.owner_name}</option>
                </select>
                <input name="reason" required minLength={8} className="field text-xs py-1.5 w-auto" placeholder="Motivo (log)" />
                <button type="submit" className="btn-primary text-xs">
                  Decidir
                </button>
              </form>
            </article>
          ))
        ) : (
          <p className="text-sm text-ink/50">Nenhuma contestação aberta.</p>
        )}
      </section>
    </>
  );
}
