"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ProofCard } from "@/components/ProofCard";
import type { Connection } from "@/lib/types";
import { useApp } from "@/lib/app-store";
import { validateReviewForm } from "@/lib/validations";

export function ReviewModal({
  connection,
  onClose,
}: {
  connection: Connection | null;
  onClose: () => void;
}) {
  const { me, createReview } = useApp();
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [gratification, setGratification] = useState(false);
  const [jobInterest, setJobInterest] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  if (!connection || !me || !mounted) return null;

  const revieweeId =
    connection.requester_id === me.id ? connection.owner_id : connection.requester_id;
  const revieweeName =
    connection.requester_id === me.id
      ? connection.owner?.full_name
      : connection.requester?.full_name;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const check = validateReviewForm({ rating, comment: comment.trim() });
    if (!check.ok) {
      setError(check.error);
      return;
    }
    const res = createReview({
      connection_id: connection!.id,
      reviewee_id: revieweeId,
      rating,
      comment: comment.trim(),
      had_voluntary_gratification: gratification,
      interest_in_job_or_partnership: jobInterest,
    });
    if (!res.ok) {
      setError(res.error || "Falha ao salvar avaliação.");
      return;
    }
    setDone(true);
  }

  return createPortal(
    <div className="sheet-backdrop" onClick={onClose} role="presentation">
      <div
        role="dialog"
        aria-modal="true"
        className="sheet-modal animate-rise"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-ink/15 sm:hidden" aria-hidden />
        <div className="flex items-start justify-between gap-3 mb-4 min-w-0">
          <div className="min-w-0 break-safe">
            <p className="text-xs font-bold uppercase tracking-wider text-amber-700">
              Avaliação pós-troca
            </p>
            <h2 className="font-display text-xl font-bold text-ink mt-1 break-words">
              Avaliar {revieweeName || "parceiro"}
            </h2>
          </div>
          <button type="button" onClick={onClose} className="btn-ghost text-sm px-2 py-1">
            Fechar
          </button>
        </div>

        {done ? (
          <div className="space-y-4">
            <p className="text-sm text-ink/70">
              Avaliação registrada. Aqui está o <strong>Cartão de Prova de Execução</strong>{" "}
              copiável/compartilhável.
            </p>
            <ProofCard
              connection={connection}
              review={{
                rating,
                comment: comment.trim(),
                had_voluntary_gratification: gratification,
                interest_in_job_or_partnership: jobInterest,
              }}
              reviewerName={me.full_name}
              revieweeName={revieweeName || undefined}
            />
            <button type="button" className="btn-primary w-full" onClick={onClose}>
              Fechar
            </button>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <div>
              <label className="label">Nota (1–5)</label>
              <div className="flex gap-2">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setRating(n)}
                    className={`h-10 w-10 rounded-xl border font-bold transition ${
                      rating === n
                        ? "border-amber-500 bg-amber-50 text-amber-800"
                        : "border-ink/10 text-ink/50 hover:border-amber-300"
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="label" htmlFor="comment">
                Comentário (entrega / clareza)
              </label>
              <textarea
                id="comment"
                required
                rows={3}
                className="field"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
              />
            </div>
            <label className="flex items-start gap-2 text-sm">
              <input
                type="checkbox"
                className="mt-1"
                checked={gratification}
                onChange={(e) => setGratification(e.target.checked)}
              />
              <span>
                <strong>Gratificação financeira voluntária enviada</strong> — opcional e separada
                dos Testacoins.
              </span>
            </label>
            <label className="flex items-start gap-2 text-sm">
              <input
                type="checkbox"
                className="mt-1"
                checked={jobInterest}
                onChange={(e) => setJobInterest(e.target.checked)}
              />
              <span>
                <strong>Interesse em proposta de emprego ou parceria</strong>.
              </span>
            </label>
            {error ? <p className="text-sm font-semibold text-red-700">{error}</p> : null}
            <button type="submit" className="btn-primary w-full">
              Publicar avaliação
            </button>
          </form>
        )}
      </div>
    </div>,
    document.body
  );
}
