"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { DeliveryActions } from "@/components/DeliveryActions";
import { ReviewModal } from "@/components/ReviewModal";
import { TestacoinsBadge } from "@/components/TestacoinsBadge";
import { formatTestacoins } from "@/lib/pricing";
import { EXCHANGE_SIDE_LABEL, exchangeSideOnConnection, visibleAgreedContact } from "@/lib/access";
import { useApp } from "@/lib/app-store";
import type { Connection } from "@/lib/types";

function AuctionCompare({
  connections,
  ownerId,
}: {
  connections: Connection[];
  ownerId: string;
}) {
  const groups = new Map<string, Connection[]>();
  for (const connection of connections) {
    if (connection.owner_id !== ownerId || connection.status !== "pendente") continue;
    if (!connection.post?.reverse_auction) continue;
    const list = groups.get(connection.post_id) || [];
    list.push(connection);
    groups.set(connection.post_id, list);
  }
  if (!groups.size) return null;
  return (
    <section className="mb-6 space-y-3" aria-label="Leilão reverso">
      <h2 className="font-display text-lg font-bold">Leilão reverso</h2>
      {[...groups.entries()].map(([postId, items]) => {
        const ranked = [...items].sort(
          (a, b) => (a.estimated_hours ?? 999) - (b.estimated_hours ?? 999)
        );
        return (
          <article key={postId} className="rounded-2xl border border-ink/10 bg-white p-4">
            <p className="text-sm font-semibold">{ranked[0]?.post?.title}</p>
            <ol className="mt-2 space-y-1 text-sm text-ink/70">
              {ranked.map((item, index) => (
                <li key={item.id}>
                  {index + 1}. {item.requester?.full_name || "Proposta"} ·{" "}
                  {item.estimated_hours ?? "—"} h · {formatTestacoins(item.testacoins_amount)} ·{" "}
                  {item.scope_summary}
                </li>
              ))}
            </ol>
          </article>
        );
      })}
    </section>
  );
}

type Panel = "recebidas" | "enviadas" | "andamento" | "concluidas";

const tabs: { id: Panel; label: string }[] = [
  { id: "recebidas", label: "Recebidas" },
  { id: "enviadas", label: "Enviadas" },
  { id: "andamento", label: "Em Andamento" },
  { id: "concluidas", label: "Concluídas" },
];

export default function ConexoesPage() {
  const { me, connections, updateConnectionStatus, reviews, fileReport, mode } = useApp();
  const [filter, setFilter] = useState<Panel>("recebidas");
  const [reviewTarget, setReviewTarget] = useState<Connection | null>(null);
  const [flash, setFlash] = useState("");

  const mine = useMemo(() => {
    if (!me) return [];
    return connections.filter(
      (c) => c.requester_id === me.id || c.owner_id === me.id
    );
  }, [connections, me]);

  const list = useMemo(() => {
    if (!me) return [];
    switch (filter) {
      case "recebidas":
        return mine.filter((c) => c.owner_id === me.id && c.status === "pendente");
      case "enviadas":
        return mine.filter((c) => c.requester_id === me.id && c.status === "pendente");
      case "andamento":
        return mine.filter((c) => c.status === "aceita");
      case "concluidas":
        return mine.filter((c) => c.status === "concluida");
      default:
        return mine;
    }
  }, [mine, filter, me]);

  if (!me) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-bold mb-3">Minhas Conexões</h1>
        <p className="text-ink/60 mb-6">Entre para ver propostas e trocas com pessoas reais.</p>
        <Link href="/entrar" className="btn-primary">
          Entrar
        </Link>
      </div>
    );
  }

  function act(id: string, status: "aceita" | "recusada" | "cancelada" | "concluida") {
    const res = updateConnectionStatus(id, status);
    setFlash(res.ok ? "Atualizado." : res.error || "Não foi possível atualizar.");
  }

  return (
    <div className="stage-bg min-h-[70vh] py-8 sm:py-10">
      <div className="page-shell max-w-3xl mx-auto min-w-0">
        <h1 className="font-display text-3xl font-extrabold tracking-tight mb-2">
          Minhas Conexões
        </h1>
        <p className="text-sm text-ink/60 mb-6 leading-relaxed">
          Recebidas, enviadas, em andamento e concluídas — com o valor acordado em Testacoins.
          Contato só após aceite. Pessoas reais, sem bots.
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

        {me ? (
          <AuctionCompare connections={mine} ownerId={me.id} />
        ) : null}

        {flash ? (
          <p className="mb-4 text-sm font-semibold text-emerald-800 bg-emerald-50 border border-emerald-100 rounded-xl px-3 py-2">
            {flash}
          </p>
        ) : null}

        <div className="space-y-4">
          {list.map((c) => {
            const iAmOwner = c.owner_id === me.id;
            const other = iAmOwner ? c.requester : c.owner;
            const alreadyReviewed = reviews.some(
              (r) => r.connection_id === c.id && r.reviewer_id === me.id
            );
            const side = c.post ? exchangeSideOnConnection(c.post, c, me.id) : null;
            const contact = visibleAgreedContact(me.id, c);

            return (
              <article
                key={c.id}
                className="rounded-2xl border border-ink/10 bg-white p-5 shadow-sm"
              >
                <div className="mb-3">
                  <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                    {c.status}
                  </p>
                  <h2 className="font-display text-lg font-bold mt-1">
                    {c.post?.title || "Oportunidade"}
                  </h2>
                  <p className="text-sm text-ink/60">
                    Com{" "}
                    {other ? (
                      <Link
                        href={`/perfil/${other.id}`}
                        className="font-semibold text-ink hover:text-emerald-700"
                      >
                        {other.full_name}
                      </Link>
                    ) : (
                      "parceiro"
                    )}{" "}
                    · {side ? EXCHANGE_SIDE_LABEL[side] : iAmOwner ? "Você publicou" : "Você propôs"}
                  </p>
                </div>
                <p className="text-sm text-ink/70 mb-2">
                  <strong>Mensagem:</strong> {c.message}
                </p>
                <p className="text-sm text-ink/70 mb-2">
                  <strong>Escopo:</strong> {c.scope_summary}
                </p>
                <div className="mb-3 rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <TestacoinsBadge
                      amount={c.testacoins_amount}
                      size="sm"
                      hint={
                        c.post?.post_type === "busca"
                          ? "Proposta em horas. Os Testacoins entram no OK da conclusão."
                          : "Custo ou rendimento registrado. Move só na conclusão."
                      }
                    />
                    {c.estimated_hours ? (
                      <span className="text-[11px] text-ink/55">{c.estimated_hours} h registradas</span>
                    ) : null}
                    {c.status === "pendente" ? (
                      <span className="text-[11px] font-semibold text-amber-900">
                        Confirme este acordo antes de aceitar
                      </span>
                    ) : null}
                    {c.status === "aceita" ? (
                      <span className="text-[11px] font-semibold text-amber-900">
                        Será liquidado ao concluir
                      </span>
                    ) : null}
                    {c.status === "concluida" ? (
                      <span className="text-[11px] font-semibold text-emerald-800">
                        Acordo liquidado no extrato
                      </span>
                    ) : null}
                  </div>
                  <p className="text-[11px] text-ink/55 mt-1 leading-relaxed">
                    Valor combinado e registrado na plataforma (não por horas de relógio). Só
                    credita/debita na conclusão. Gratificação financeira voluntária é opção
                    separada na avaliação.
                  </p>
                </div>
                {contact ? (
                  <p className="text-sm rounded-xl bg-emerald-50 border border-emerald-100 px-3 py-2 text-emerald-950 mb-3">
                    <strong>Canal de contato:</strong> {contact}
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
                        onClick={() => act(c.id, "aceita")}
                      >
                        Aceitar
                      </button>
                      <button
                        type="button"
                        className="btn-secondary text-sm py-2"
                        onClick={() => act(c.id, "recusada")}
                      >
                        Recusar
                      </button>
                    </>
                  ) : null}
                  {!iAmOwner && c.status === "pendente" ? (
                    <button
                      type="button"
                      className="btn-secondary text-sm py-2"
                      onClick={() => act(c.id, "cancelada")}
                    >
                      Cancelar proposta
                    </button>
                  ) : null}
                  {c.status === "aceita" && mode === "supabase" ? (
                    <DeliveryActions connection={c} meId={me.id} />
                  ) : null}
                  {c.status === "aceita" && mode !== "supabase" ? (
                    <button
                      type="button"
                      className="btn-secondary text-sm py-2"
                      onClick={() => act(c.id, "concluida")}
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
                  {c.status === "concluida" ? (
                    <Link href={`/prova/${c.id}`} className="btn-secondary text-sm py-2">
                      Prova pública
                    </Link>
                  ) : null}
                  {alreadyReviewed ? (
                    <span className="text-xs font-semibold text-emerald-700 self-center">
                      Avaliação enviada
                    </span>
                  ) : null}
                  <details className="text-xs text-ink/60">
                    <summary className="cursor-pointer font-semibold">Denunciar</summary>
                    <form
                      className="mt-2 flex flex-wrap gap-2"
                      onSubmit={(e) => {
                        e.preventDefault();
                        const fd = new FormData(e.currentTarget);
                        const reason = String(fd.get("reason") || "");
                        const res = fileReport({
                          target_type: "post",
                          target_id: c.post_id,
                          reason,
                        });
                        setFlash(res.ok ? "Denúncia registrada." : res.error || "Não foi possível denunciar.");
                        if (res.ok) e.currentTarget.reset();
                      }}
                    >
                      <input
                        name="reason"
                        required
                        minLength={8}
                        className="field text-xs py-1.5"
                        placeholder="Motivo da denúncia"
                      />
                      <button type="submit" className="btn-secondary text-xs py-1.5">
                        Enviar
                      </button>
                    </form>
                  </details>
                </div>
              </article>
            );
          })}
        </div>

        {!list.length ? (
          <p className="text-center text-ink/50 py-16">Nenhuma conexão neste painel.</p>
        ) : null}
      </div>

      <ReviewModal connection={reviewTarget} onClose={() => setReviewTarget(null)} />
    </div>
  );
}
