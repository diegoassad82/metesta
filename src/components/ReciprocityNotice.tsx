import Link from "next/link";
import {
  PROFESSIONAL_GROWTH_CONTRIBUTIONS,
  RECIPROCITY_NOTICE,
} from "@/lib/reciprocity";

/** Aviso amigável + atalho para publicar oferta após a 1.ª entrega. */
export function ReciprocityNotice({ compact = false }: { compact?: boolean }) {
  return (
    <div
      role="status"
      className={`rounded-xl border border-emerald-200 bg-emerald-50/90 text-emerald-950 ${
        compact ? "px-3 py-2.5 text-[11px] leading-snug" : "px-4 py-3 text-sm leading-relaxed"
      }`}
    >
      <p className="font-bold mb-1">Reciprocidade após a 1.ª entrega</p>
      <p className="mb-2">{RECIPROCITY_NOTICE}</p>
      <p className="font-semibold mb-1">Exemplos de contribuição:</p>
      <ul className="mb-3 list-disc pl-4 space-y-0.5">
        {PROFESSIONAL_GROWTH_CONTRIBUTIONS.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
      <Link
        href="/publicar?tipo=oferta"
        className="inline-flex items-center justify-center rounded-xl bg-emerald-700 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-800"
      >
        Cadastrar oferta / contribuição
      </Link>
    </div>
  );
}
