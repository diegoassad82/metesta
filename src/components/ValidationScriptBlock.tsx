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

  return (
    <div
      className={`rounded-xl border border-ink/10 bg-surface/80 ${
        compact ? "mt-3 px-3 py-2" : "mt-3 px-3.5 py-3"
      }`}
      aria-label="Roteiro de Validação em 3 Pontos"
    >
      <p
        className={`font-bold text-emerald-800 ${
          compact ? "text-[10px] mb-1.5" : "text-xs mb-2"
        }`}
      >
        Roteiro de Validação · 3 pontos
      </p>
      <ol className={`space-y-1.5 ${compact ? "text-[11px]" : "text-xs"} text-ink/75`}>
        {points.map((p, i) => (
          <li key={p.key} className="leading-snug">
            <span className="font-bold text-ink/90">
              {i + 1}. {p.label}:
            </span>{" "}
            {p.value}
          </li>
        ))}
      </ol>
    </div>
  );
}
