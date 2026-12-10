"use client";

import { useState } from "react";
import {
  buildProofCardData,
  formatProofCardText,
  type ProofCardInput,
} from "@/lib/proof-card";

export function ProofCard(props: ProofCardInput) {
  const data = buildProofCardData(props);
  const text = formatProofCardText(data);
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div
      className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 text-amber-950"
      aria-label="Cartão de Prova de Execução"
    >
      <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wider text-amber-800">
            Cartão de Prova de Execução
          </p>
          <h3 className="font-display text-lg font-bold text-ink mt-1 leading-snug">
            {data.title}
          </h3>
        </div>
        {data.sealLabel ? (
          <span className="rounded-lg bg-emerald-700 px-2.5 py-1 text-[11px] font-bold text-white">
            {data.sealLabel}
          </span>
        ) : null}
      </div>

      <dl className="grid gap-1.5 text-xs text-ink/75 mb-3">
        <div>
          <dt className="inline font-bold text-ink/90">Escopo: </dt>
          <dd className="inline">{data.scope}</dd>
        </div>
        <div>
          <dt className="sr-only">Testacoins</dt>
          <dd className="inline">{data.testacoins} Testacoins</dd>
        </div>
        <div>
          <dt className="inline font-bold text-ink/90">Nota: </dt>
          <dd className="inline">
            {data.rating}/5 · {data.revieweeName}
          </dd>
        </div>
        <div>
          <dt className="inline font-bold text-ink/90">Feedback: </dt>
          <dd className="inline">{data.comment}</dd>
        </div>
        <div>
          <dt className="inline font-bold text-ink/90">Gratificação financeira voluntária: </dt>
          <dd className="inline">{data.hadVoluntaryGratification ? "sim" : "não"}</dd>
        </div>
        <div>
          <dt className="inline font-bold text-ink/90">Interesse em emprego/parceria: </dt>
          <dd className="inline">{data.openToHireOrPartnership ? "sim" : "não"}</dd>
        </div>
      </dl>

      <pre className="mb-3 max-h-40 overflow-auto rounded-xl bg-white/80 border border-amber-100 p-3 text-[11px] leading-relaxed whitespace-pre-wrap text-ink/70">
        {text}
      </pre>

      <button type="button" className="btn-secondary w-full text-sm py-2" onClick={copy}>
        {copied ? "Copiado!" : "Copiar / compartilhar prova"}
      </button>
      <a
        href={`/prova/${props.connection.id}`}
        target="_blank"
        rel="noopener"
        className="mt-2 block text-center text-xs font-bold text-amber-900 underline"
      >
        Abrir link público para LinkedIn ou currículo
      </a>
    </div>
  );
}
