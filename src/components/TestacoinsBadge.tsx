"use client";

import { useState } from "react";
import { formatTestacoins } from "@/lib/pricing";

export function TestacoinsBadge({
  amount,
  hint = "Crédito interno da comunidade. Sem conversão automática em dinheiro.",
  size = "md",
  label,
}: {
  amount: number | null;
  hint?: string;
  size?: "sm" | "md";
  /** Mantido só para leitores de tela. O texto visível é o valor e a palavra Testacoins. */
  label?: string;
}) {
  const [pinned, setPinned] = useState(false);
  const pad = size === "sm" ? "px-2 py-0.5 text-[11px]" : "px-2.5 py-1 text-xs";
  const text = amount == null ? "Após conclusão e OK" : formatTestacoins(amount);

  return (
    <span className="relative inline-flex group">
      <button
        type="button"
        className={`rounded-md font-semibold text-amber-900 underline decoration-amber-300 decoration-1 underline-offset-2 ${pad}`}
        aria-expanded={pinned}
        aria-label={label ? `${label}: ${text}` : text}
        onClick={() => setPinned((open) => !open)}
      >
        {text}
      </button>
      <span
        role="tooltip"
        className={`absolute left-0 top-full z-20 mt-1 w-60 rounded-lg border border-ink/10 bg-white p-2 text-[11px] font-medium leading-snug text-ink/75 ${
          pinned ? "block" : "hidden group-hover:block"
        }`}
      >
        {hint}
      </span>
    </span>
  );
}
