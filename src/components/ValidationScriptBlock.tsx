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
      <details className="mt-3 text-ink/70">
        <summary className="cursor-pointer text-[11px] font-semibold text-emerald-800">
          Roteiro de Validação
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
