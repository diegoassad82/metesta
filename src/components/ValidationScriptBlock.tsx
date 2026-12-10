import { getValidationScriptPoints, hasValidationScript } from "@/lib/validation-script";
import type { Post } from "@/lib/types";

export function ValidationScriptBlock({
  post,
  compact = false,
}: {
  post: Post;
  compact?: boolean;
}) {
  if (!hasValidationScript(post)) return null;
  const points = getValidationScriptPoints(post);

  const list = (
    <ol className={`space-y-1.5 ${compact ? "text-[11px]" : "text-xs"} text-ink/75`}>
      {points.map((p, i) => (
        <li key={p.key} className="leading-snug">
          <span className="font-semibold text-ink/80">
            {i + 1}. {p.label}:
          </span>{" "}
          {p.value}
        </li>
      ))}
    </ol>
  );

  if (compact) {
    return (
      <details className="group mt-3 rounded-xl bg-slate-50 px-3 py-2.5 text-ink/70">
        <summary className="flex min-h-6 cursor-pointer list-none items-center gap-2 text-[13px] [&::-webkit-details-marker]:hidden">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#047857" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M9 11l3 3 8-8" />
            <path d="M20 12v6a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h9" />
          </svg>
          <span className="font-semibold text-ink">Roteiro de Validação</span>
          <span className="text-slate-500">{points.length} critérios</span>
          <span className="ml-auto font-bold text-emerald-700 group-open:hidden">Ver</span>
          <span className="ml-auto hidden font-bold text-emerald-700 group-open:inline">Fechar</span>
        </summary>
        <div className="mt-2">{list}</div>
      </details>
    );
  }

  return (
    <div className="mt-3" aria-label="Roteiro de Validação em 3 Pontos">
      <p className="text-xs font-semibold text-emerald-800 mb-2">Roteiro de Validação · 3 pontos</p>
      {list}
    </div>
  );
}
