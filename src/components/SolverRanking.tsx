"use client";

import Link from "next/link";
import type { SolverRank } from "@/lib/dynamics";

export function SolverRanking({ ranks }: { ranks: SolverRank[] }) {
  if (!ranks.length) return null;

  return (
    <section
      className="rounded-2xl border border-ink/10 bg-white/90 p-4 sm:p-5"
      aria-label="Ranking de resolvedores"
    >
      <p className="text-xs font-bold uppercase tracking-wider text-amber-700 mb-1">
        Destaque
      </p>
      <h2 className="font-display text-lg font-bold text-ink mb-1">
        Ranking de resolvedores
      </h2>
      <p className="text-[11px] text-ink/55 mb-4 leading-snug">
        Quem concluiu trocas, tem reputação e sinaliza disponibilidade — junto a
        validação de ideias, agentes e demais áreas.
      </p>
      <ol className="space-y-3">
        {ranks.map((r, i) => (
          <li
            key={r.profile.id}
            className="flex items-start gap-3 border-t border-ink/5 pt-3 first:border-0 first:pt-0"
          >
            <span className="w-7 h-7 rounded-lg bg-ink text-white text-xs font-extrabold flex items-center justify-center shrink-0">
              {i + 1}
            </span>
            <div className="min-w-0 flex-1">
              <Link
                href={`/perfil/${r.profile.id}`}
                className="font-semibold text-sm text-ink hover:text-emerald-700"
              >
                {r.profile.full_name}
              </Link>
              <p className="text-[11px] text-ink/55">
                {r.completed} concluída{r.completed === 1 ? "" : "s"} · ★{" "}
                {r.reputation_avg.toFixed(1)}
              </p>
              {r.seals.length ? (
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {r.seals.map((s) => (
                    <span
                      key={s.id}
                      className="rounded-md border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold text-amber-900"
                    >
                      {s.label}
                    </span>
                  ))}
                </div>
              ) : null}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
