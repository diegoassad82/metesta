"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ReviewModal } from "@/components/ReviewModal";
import { useDemo } from "@/lib/demo-store";
import type { Connection, ConnectionStatus } from "@/lib/types";

const tabs: { id: ConnectionStatus | "todas"; label: string }[] = [
  { id: "todas", label: "Todas" },
  { id: "pendente", label: "Pendentes" },
  { id: "aceita", label: "Aceitas" },
  { id: "concluida", label: "Concluídas" },
];

export default function ConexoesPage() {
  const { me, connections, updateConnectionStatus, reviews } = useDemo();
  const [filter, setFilter] = useState<(typeof tabs)[number]["id"]>("todas");
  const [reviewTarget, setReviewTarget] = useState<Connection | null>(null);

  const mine = useMemo(() => {
    if (!me) return [];
    return connections.filter(
      (c) => c.requester_id === me.id || c.owner_id === me.id
    );
  }, [connections, me]);

  const list = useMemo(() => {
    if (filter === "todas") return mine;
    return mine.filter((c) => c.status === filter);
  }, [mine, filter]);

  if (!me) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-bold mb-3">Suas conexões</h1>
        <p className="text-ink/60 mb-6">Entre para ver propostas e trocas.</p>
        <Link href="/entrar" className="btn-primary">
          Entrar
        </Link>
      </div>
    );
  }

  return (
    <div className="stage-bg min-h-[70vh] px-4 sm:px-6 py-10">
      <div className="max-w-3xl mx-auto">
        <h1 className="font-display text-3xl font-extrabold tracking-tight mb-2">Conexões</h1>
        <p className="text-sm text-ink/60 mb-6 leading-relaxed">
          Contato combinado só aparece após status <strong>aceita</strong> ou{" "}
          <strong>concluída</strong>.
        </p>

        <div className="flex flex-wrap gap-2 mb-6">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setFilter(t.id)}
              className={`rounded-xl px-3 py-2 text-sm font-bold ${
                filter === t.id ? "bg-ink text-white" : "bg-white border border-ink/10"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="space-y-4">
          {list.map((c) => {
            const iAmOwner = c.owner_id === me.id;
            const other = iAmOwner ? c.requester : c.owner;
            const alreadyReviewed = reviews.some(
              (r) => r.connection_id === c.id && r.reviewer_id === me.id
            );
            const showContact = c.status === "aceita" || c.status === "concluida";

            return (
              <article
                key={c.id}
                className="rounded-2xl border border-ink/10 bg-white p-5 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                      {c.status}
                    </p>
                    <h2 className="font-display text-lg font-bold mt-1">
                      {c.post?.title || "Oportunidade"}
                    </h2>
                    <p className="text-sm text-ink/60">
                      Com{" "}
                      {other ? (
                        <Link href={`/perfil/${other.id}`} className="font-semibold text-ink hover:text-emerald-700">
                          {other.full_name}
                        </Link>
                      ) : (
                        "parceiro"
                      )}{" "}
                      · você é {iAmOwner ? "dono do post" : "solicitante"}
                    </p>
                  </div>
                </div>
                <p className="text-sm text-ink/70 mb-2">
                  <strong>Mensagem:</strong> {c.message}
                </p>
                <p className="text-sm text-ink/70 mb-3">
                  <strong>Escopo:</strong> {c.scope_summary}
                </p>
                {showContact ? (
                  <p className="text-sm rounded-xl bg-emerald-50 border border-emerald-100 px-3 py-2 text-emerald-950 mb-3">
                    <strong>Canal de contato:</strong> {c.agreed_contact || "Combinar entre as partes"}
                  </p>
                ) : (
                  <p className="text-xs text-ink/50 mb-3">
                    Contato oculto até o aceite da conexão.
                  </p>
                )}

                <div className="flex flex-wrap gap-2">
                  {iAmOwner && c.status === "pendente" ? (
                    <>
                      <button
                        type="button"
                        className="btn-primary text-sm py-2"
                        onClick={() => updateConnectionStatus(c.id, "aceita")}
                      >
                        Aceitar
                      </button>
                      <button
                        type="button"
                        className="btn-secondary text-sm py-2"
                        onClick={() => updateConnectionStatus(c.id, "recusada")}
                      >
                        Recusar
                      </button>
                    </>
                  ) : null}
                  {(c.status === "aceita" || c.status === "pendente") &&
                  (iAmOwner || c.requester_id === me.id) &&
                  c.status === "aceita" ? (
                    <button
                      type="button"
                      className="btn-secondary text-sm py-2"
                      onClick={() => updateConnectionStatus(c.id, "concluida")}
                    >
                      Marcar como concluída
                    </button>
                  ) : null}
                  {c.status === "concluida" && !alreadyReviewed ? (
                    <button
                      type="button"
                      className="btn-primary text-sm py-2"
                      onClick={() => setReviewTarget(c)}
                    >
                      Avaliar troca
                    </button>
                  ) : null}
                  {alreadyReviewed ? (
                    <span className="text-xs font-semibold text-emerald-700 self-center">
                      Avaliação enviada
                    </span>
                  ) : null}
                </div>
              </article>
            );
          })}
        </div>

        {!list.length ? (
          <p className="text-center text-ink/50 py-16">Nenhuma conexão neste filtro.</p>
        ) : null}
      </div>

      <ReviewModal connection={reviewTarget} onClose={() => setReviewTarget(null)} />
    </div>
  );
}
