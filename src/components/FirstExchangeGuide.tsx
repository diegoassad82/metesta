"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useApp } from "@/lib/app-store";
import { STARTER_SKILLS, firstExchangeProgress, starterMatches } from "@/lib/first-exchange";

/** Onboarding "Primeira troca em 7 dias": some quando a 1ª troca é concluída. */
export function FirstExchangeGuide() {
  const { me, posts, connections } = useApp();
  const progress = useMemo(() => (me ? firstExchangeProgress(me, posts, connections) : null), [me, posts, connections]);
  const picks = useMemo(() => (me ? starterMatches(me, posts) : []), [me, posts]);
  if (!me || !progress || progress.done) return null;

  const steps = [
    {
      done: progress.verified,
      label: "Verifique sua identidade",
      detail: progress.verified ? "Feito." : me.verification_status === "pendente" ? "Em análise, prazo de até 48h." : null,
      href: progress.verified ? null : "/conta",
      cta: "Enviar documentos",
    },
    {
      done: progress.hasOffer,
      label: "Cadastre uma oferta, mesmo simples",
      detail: progress.hasOffer ? "Feito." : null,
      href: progress.hasOffer ? null : "/publicar?tipo=oferta",
      cta: "Criar oferta",
    },
    {
      done: progress.hasConnection,
      label: "Proponha ou aceite uma troca",
      detail: progress.hasConnection ? "Feito." : "Comece por uma das sugestões abaixo.",
      href: null,
      cta: "",
    },
    {
      done: false,
      label: "Conclua e ganhe o bônus da 1ª troca",
      detail: "TestaCoins extras quando as duas partes confirmarem a entrega.",
      href: null,
      cta: "",
    },
  ];

  const doneCount = steps.filter((s) => s.done).length;

  return (
    <section aria-label="Sua primeira troca" className="card mb-6 space-y-5 p-5 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-extrabold uppercase tracking-[0.1em] text-emerald-700">Primeira troca em 7 dias</p>
          <h2 className="mt-1 text-xl font-extrabold tracking-tight">Seu caminho até a primeira troca</h2>
        </div>
        <div className="flex min-w-[160px] items-center gap-3">
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100" aria-hidden>
            <div className="h-full rounded-full bg-emerald-500" style={{ width: `${(doneCount / steps.length) * 100}%` }} />
          </div>
          <span className="text-sm font-bold text-slate-600">
            {doneCount} de {steps.length}
          </span>
        </div>
      </div>

      <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map((s, i) => (
          <li
            key={s.label}
            className={`flex flex-col gap-2 rounded-2xl border p-4 ${
              s.done ? "border-emerald-200 bg-emerald-50/60" : "border-slate-200 bg-white"
            }`}
          >
            <span
              aria-hidden
              className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-extrabold ${
                s.done ? "bg-emerald-600 text-white" : i === doneCount ? "border-2 border-emerald-600 text-emerald-700" : "bg-slate-100 text-slate-500"
              }`}
            >
              {s.done ? "✓" : i + 1}
            </span>
            <p className={`text-sm font-bold leading-snug ${s.done ? "text-slate-500 line-through" : "text-ink"}`}>{s.label}</p>
            {s.detail && !s.done ? <p className="text-xs leading-relaxed text-slate-500">{s.detail}</p> : null}
            {s.href ? (
              <Link href={s.href} className="mt-auto text-sm font-bold text-emerald-700 hover:text-emerald-800">
                {s.cta} →
              </Link>
            ) : null}
          </li>
        ))}
      </ol>

      {!progress.hasOffer ? (
        <div>
          <p className="mb-2 text-sm font-bold">Todo mundo sabe fazer algo. Ideias para começar:</p>
          <div className="flex flex-wrap gap-2">
            {STARTER_SKILLS.map((skill) => (
              <Link
                key={skill}
                href={`/publicar?tipo=oferta&titulo=${encodeURIComponent(skill)}`}
                className="chip h-8 border border-slate-200 bg-white text-slate-700 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800"
              >
                + {skill}
              </Link>
            ))}
          </div>
        </div>
      ) : null}

      {!progress.hasConnection && picks.length ? (
        <div>
          <p className="mb-2 text-sm font-bold">3 trocas para começar agora:</p>
          <ul className="grid gap-2 sm:grid-cols-3">
            {picks.map((m) => (
              <li key={m.post.id} className="rounded-2xl border border-slate-200 bg-white p-3 text-sm">
                <span className={`chip ${m.post.post_type === "oferta" ? "chip-oferta" : "chip-busca"}`}>
                  {m.post.post_type === "oferta" ? "Oferta" : "Busca"}
                  {m.score ? ` · ${m.score}%` : ""}
                </span>
                <p className="mt-2 font-bold leading-snug">{m.post.title}</p>
                <p className="mt-1 text-xs text-slate-500">{m.reasons[0]}</p>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}
