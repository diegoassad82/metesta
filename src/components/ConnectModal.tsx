"use client";

import { useState } from "react";
import type { Post } from "@/lib/types";
import { TermsNotice } from "@/components/TermsNotice";
import { useApp } from "@/lib/app-store";
import { validateConnectionProposal } from "@/lib/validations";

export function ConnectModal({
  post,
  onClose,
}: {
  post: Post | null;
  onClose: () => void;
}) {
  const { me, proposeConnection, acceptTerms } = useApp();
  const [message, setMessage] = useState("");
  const [scope, setScope] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  if (!post) return null;

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    if (!post) return;
    if (!me) {
      setError("Entre na conta para propor conexão.");
      return;
    }
    const fd = new FormData(e.currentTarget);
    const scope_summary = scope.trim() || post.title;
    const check = validateConnectionProposal({
      message: message.trim(),
      scope_summary,
      termsAccepted: fd.get("terms") === "on",
    });
    if (!check.ok) {
      setError(check.error);
      return;
    }
    if (!me.terms_accepted_at) acceptTerms();
    const res = proposeConnection({
      post,
      message: message.trim(),
      scope_summary,
    });
    if (!res.ok) {
      setError(res.error || "Não foi possível enviar.");
      return;
    }
    setDone(true);
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center p-4 bg-ink/50 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-lg rounded-2xl bg-white border border-ink/10 shadow-xl p-5 sm:p-6 animate-rise"
      >
        <div className="flex items-start justify-between gap-3 mb-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
              Propor Troca / Conectar
            </p>
            <h2 className="font-display text-xl font-bold text-ink mt-1">{post.title}</h2>
          </div>
          <button type="button" onClick={onClose} className="btn-ghost text-sm px-2 py-1">
            Fechar
          </button>
        </div>

        {done ? (
          <div className="space-y-4">
            <p className="text-sm text-ink/70 leading-relaxed">
              Interesse enviado. Acompanhe em <strong>Conexões</strong>. O contato só é revelado
              após aceite.
            </p>
            <button type="button" className="btn-primary w-full" onClick={onClose}>
              Entendi
            </button>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4">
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
              />
            </div>
            <TermsNotice compact />
            <label className="flex items-start gap-2 text-sm text-ink/80">
              <input type="checkbox" name="terms" className="mt-1" />
              <span>
                Aceito troca voluntária entre pessoas, sem vínculo, sem cobrança obrigatória e sem
                compartilhar dados sensíveis/sigilosos.
              </span>
            </label>
            {error ? <p className="text-sm font-semibold text-red-700">{error}</p> : null}
            <button type="submit" className="btn-primary w-full">
              Propor Troca / Conectar
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
