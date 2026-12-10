"use client";

import { useState } from "react";
import { formatTestacoins } from "@/lib/pricing";

export function CoinIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
      <circle cx="12" cy="12" r="10" fill="#F59E0B" />
      <circle cx="12" cy="12" r="6.5" fill="none" stroke="#FFFBEB" strokeWidth="1.6" />
      <path d="M9.2 9.5h5.6M12 9.5v5.6" stroke="#FFFBEB" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}

export function TestacoinsBadge({
  amount,
  hint = "Crédito interno da comunidade. Sem conversão automática em dinheiro.",
  size = "md",
  label,
}: {
  amount: number | null;
  hint?: string;
  size?: "sm" | "md";
  /** Mantido só para leitores de tela. O texto visível é o valor e a palavra TestaCoins. */
  label?: string;
}) {
  const [pinned, setPinned] = useState(false);
  const pad = size === "sm" ? "h-7 px-2 text-xs" : "h-8 px-2.5 text-sm";
  const pending = amount == null;
  const text = pending ? "Após conclusão e OK" : formatTestacoins(amount);

  return (
    <span className="relative inline-flex group">
      <button
        type="button"
        className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full font-bold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-500 ${
          pending
            ? "border border-dashed border-slate-300 bg-slate-50 text-slate-600"
            : "border border-amber-200 bg-amber-50 text-amber-900 hover:bg-amber-100"
        } ${pad}`}
        aria-expanded={pinned}
        aria-label={label ? `${label}: ${text}` : text}
        onClick={() => setPinned((open) => !open)}
      >
        {pending ? null : <CoinIcon size={size === "sm" ? 14 : 16} />}
        <span>{text}</span>
        <span
          aria-hidden="true"
          className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-ink/10 text-[10px] font-extrabold text-ink/60"
        >
          ?
        </span>
      </button>
      <span role="tooltip" className={`hint-bubble ${pinned ? "block" : "hidden group-hover:block"}`}>
        {hint}
      </span>
    </span>
  );
}
