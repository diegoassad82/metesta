"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import type { Post } from "@/lib/types";
import { ReciprocityNotice } from "@/components/ReciprocityNotice";
import { TermsNotice } from "@/components/TermsNotice";
import { TestacoinsBadge } from "@/components/TestacoinsBadge";
import { TestacoinsNotice } from "@/components/TestacoinsNotice";
import { useApp } from "@/lib/app-store";
import { checkReciprocityGate, RECIPROCITY_ERROR_CODE } from "@/lib/reciprocity";
import {
  formatTestacoins,
  hoursToTestacoins,
  showcaseTestacoins,
  TESTACOINS_PER_HOUR,
  testacoinHint,
} from "@/lib/pricing";
import { canAfford, formatAgreementLabel } from "@/lib/testacoins";
import { validateConnectionProposal } from "@/lib/validations";

export function ConnectModal({
  post,
  onClose,
}: {
  post: Post | null;
  onClose: () => void;
}) {
  const { me, posts, connections, proposeConnection, acceptTerms } = useApp();
  const [message, setMessage] = useState("");
  const [scope, setScope] = useState("");
  const [hours, setHours] = useState(2);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const reciprocity = useMemo(() => {
    if (!me || !post) return null;
    return checkReciprocityGate({
      userId: me.id,
      posts,
      connections,
      targetPost: post,
    });
  }, [me, post, posts, connections]);

  if (!post) return null;

  const blockedByReciprocity = reciprocity !== null && !reciprocity.ok;

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    if (!post) return;
    if (!me) {
      setError("Entre na conta para propor conexão.");
      return;
    }
    if (blockedByReciprocity) {
      setError(reciprocity.error);
      return;
    }
    const fd = new FormData(e.currentTarget);
    const scope_summary = scope.trim() || post.title;
    const amount =
      post.post_type === "oferta"
        ? showcaseTestacoins(post) ?? 0
        : hoursToTestacoins(hours);
    if (post.post_type === "busca" && post.reverse_auction && hours <= 0) {
      setError("Informe as horas estimadas da proposta.");
      return;
    }
    const check = validateConnectionProposal({
      message: message.trim(),
      scope_summary,
      termsAccepted: fd.get("terms") === "on",
    });
    if (!check.ok) {
      setError(check.error);
      return;
    }

    if (post.post_type === "oferta" && amount > 0) {
      const afford = canAfford(me.testacoins_balance, amount);
      if (!afford.ok) {
        setError(afford.error);
        return;
      }
    }

    if (!me.terms_accepted_at) acceptTerms();
    const res = proposeConnection({
      post,
      message: message.trim(),
      scope_summary,
      testacoins_amount: amount,
      estimated_hours:
        post.post_type === "oferta"
          ? (showcaseTestacoins(post) ?? 0) / TESTACOINS_PER_HOUR
          : hours,
    });
    if (!res.ok) {
      setError(res.error || "Não foi possível enviar.");
      return;
    }
    setDone(true);
  }

  if (!mounted) return null;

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
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
              Propor troca
            </p>
            <h2 className="font-display text-xl font-bold text-ink mt-1 break-words">{post.title}</h2>
            <div className="mt-2">
              <TestacoinsBadge
                amount={post.post_type === "oferta" ? showcaseTestacoins(post) : null}
                size="sm"
                hint={testacoinHint(post)}
              />
            </div>
          </div>
          <button type="button" onClick={onClose} className="btn-ghost text-sm px-2 py-1">
            Fechar
          </button>
        </div>

        {done ? (
          <div className="space-y-4">
            <p className="text-sm text-ink/70 leading-relaxed">
              Interesse enviado com <strong>{formatAgreementLabel(
                post.post_type === "oferta" ? showcaseTestacoins(post) ?? 0 : hoursToTestacoins(hours)
              )}</strong>{" "}
              registrados na troca. Acompanhe em <strong>Conexões</strong>. O contato só é revelado
              após aceite. Testacoins só movem na conclusão e no OK.
            </p>
            <button type="button" className="btn-primary w-full" onClick={onClose}>
              Entendi
            </button>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            {blockedByReciprocity ? (
              <ReciprocityNotice compact />
            ) : null}
            {me ? (
              <p className="text-xs text-ink/60">
                Seu saldo: <strong>{formatTestacoins(me.testacoins_balance)}</strong>
                {post.post_type === "oferta" && (showcaseTestacoins(post) ?? 0) > 0
                  ? ` · custo desta oferta: ${formatTestacoins(showcaseTestacoins(post) ?? 0)}`
                  : null}
              </p>
            ) : null}
            <div>
              <label className="label" htmlFor="msg">
                Mensagem inicial
              </label>
              <textarea
                id="msg"
                required
                rows={3}
                className="field"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Como você pode ajudar / o que espera da troca"
                disabled={blockedByReciprocity}
              />
            </div>
            <div>
              <label className="label" htmlFor="scope">
                Resumo de escopo combinado
              </label>
              <input
                id="scope"
                className="field"
                value={scope}
                onChange={(e) => setScope(e.target.value)}
                placeholder="Ex.: 1 sessão de teste + feedback em 48h"
                disabled={blockedByReciprocity}
              />
            </div>
            {post.post_type === "busca" ? (
              <div>
                <label className="label" htmlFor="estimated_hours">
                  Horas estimadas da proposta
                </label>
                <input
                  id="estimated_hours"
                  name="estimated_hours"
                  type="number"
                  min={1}
                  step={1}
                  className="field"
                  value={hours}
                  onChange={(e) => setHours(Math.max(1, Math.floor(Number(e.target.value) || 1)))}
                  disabled={blockedByReciprocity}
                />
                <p className="mt-1 text-[11px] text-ink/55 leading-relaxed">
                  {hoursToTestacoins(hours) > 0
                    ? `${formatTestacoins(hoursToTestacoins(hours))} se a proposta for aceita e a troca receber OK.`
                    : "Informe as horas do escopo."}{" "}
                  A busca não tem preço fechado na vitrine.
                </p>
              </div>
            ) : (
              <p className="text-[11px] text-ink/55 leading-relaxed">
                Quem oferece já registrou as horas. O total da troca é{" "}
                {formatTestacoins(showcaseTestacoins(post) ?? 0)}.
              </p>
            )}
            <TestacoinsNotice compact />
            <TermsNotice compact />
            <label className="flex items-start gap-2 text-sm text-ink/80">
              <input
                type="checkbox"
                name="terms"
                className="mt-1"
                disabled={blockedByReciprocity}
              />
              <span>
                Aceito troca voluntária entre pessoas, sem vínculo empregatício, sem cobrança
                obrigatória e sem compartilhar dados sensíveis/sigilosos. Gratificação financeira,
                se houver, é voluntária e separada dos Testacoins.
              </span>
            </label>
            {error ? (
              <p className="text-sm font-semibold text-red-700" data-error-code={RECIPROCITY_ERROR_CODE}>
                {error}
              </p>
            ) : null}
            <button
              type="submit"
              className="btn-primary w-full disabled:opacity-60"
              disabled={blockedByReciprocity}
            >
              Propor troca
            </button>
          </form>
        )}
      </div>
    </div>,
    document.body
  );
}
