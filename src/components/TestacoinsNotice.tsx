"use client";

import { useState } from "react";
import { TESTACOINS_NOTICE } from "@/lib/testacoins";

export function TestacoinsNotice({ compact = false }: { compact?: boolean }) {
  return (
    <div
      className={`rounded-xl border border-amber-200 bg-amber-50/80 text-amber-950 ${
        compact ? "px-3 py-2 text-[11px] leading-snug" : "px-3.5 py-3 text-xs leading-relaxed"
      }`}
    >
      <p className="font-bold mb-0.5">Sobre TestaCoins</p>
      <p>{TESTACOINS_NOTICE}</p>
    </div>
  );
}

/** "?" discreto com o texto sobre TestaCoins num balão. */
export function TestacoinsHint({ text = TESTACOINS_NOTICE }: { text?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <span className="group relative inline-flex">
      <button
        type="button"
        aria-label="Sobre TestaCoins"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-ink/10 text-[11px] font-extrabold text-ink/70 hover:bg-ink/15"
      >
        ?
      </button>
      <span role="tooltip" className={`hint-bubble ${open ? "block" : "hidden group-hover:block"}`}>
        {text}
      </span>
    </span>
  );
}
