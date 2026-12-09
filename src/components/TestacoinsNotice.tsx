import { TESTACOINS_NOTICE } from "@/lib/testacoins";

export function TestacoinsNotice({ compact = false }: { compact?: boolean }) {
  return (
    <div
      className={`rounded-xl border border-amber-200 bg-amber-50/80 text-amber-950 ${
        compact ? "px-3 py-2 text-[11px] leading-snug" : "px-3.5 py-3 text-xs leading-relaxed"
      }`}
    >
      <p className="font-bold mb-0.5">Sobre Testacoins</p>
      <p>{TESTACOINS_NOTICE}</p>
    </div>
  );
}
