"use client";

import { useState } from "react";

/** Compartilhar a Prova no LinkedIn (a imagem vem do opengraph-image da rota). */
export function ShareProof({ proofId, title }: { proofId: string; title: string }) {
  const [copied, setCopied] = useState(false);
  const url = typeof window === "undefined" ? `/prova/${proofId}` : `${window.location.origin}/prova/${proofId}`;
  const linkedin = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(`Entreguei "${title}" e a comunidade Me Testa comprovou: ${url}`);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="mt-5 flex flex-wrap gap-2">
      <a
        href={linkedin}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex min-h-11 items-center rounded-xl bg-[#0A66C2] px-4 text-sm font-bold text-white transition hover:bg-[#004182]"
      >
        Compartilhar no LinkedIn
      </a>
      <button
        type="button"
        onClick={copy}
        className="inline-flex min-h-11 items-center rounded-xl border border-amber-300 bg-white px-4 text-sm font-bold text-amber-900 transition hover:bg-amber-100"
      >
        {copied ? "Texto copiado" : "Copiar texto e link"}
      </button>
    </div>
  );
}
