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
      detail: "Testacoins extras quando as duas partes confirmarem a entrega.",
      href: null,
      cta: "",
    },
  ];

  return (
    <section
      aria-label="Sua primeira troca"
      className="mb-6 rounded-3xl border border-emerald-200 bg-emerald-50/60 p-5 sm:p-6 space-y-4"
    >
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">Primeira troca em 7 dias</p>
        <h2 className="font-display text-xl font-bold">Seu caminho até a primeira troca</h2>
      </div>
      <ol className="space-y-2 text-sm">
        {steps.map((s, i) => (
          <li key={s.label} className="flex flex-wrap items-center gap-2">
            <span aria-hidden className={`font-bold ${s.done ? "text-emerald-700" : "text-ink/40"}`}>
              {s.done ? "✓" : `${i + 1}.`}
            </span>
            <span className={s.done ? "text-ink/55 line-through" : "font-semibold"}>{s.label}</span>
            {s.detail && !s.done ? <span className="text-xs text-ink/55">{s.detail}</span> : null}
            {s.href ? (
              <Link href={s.href} className="text-xs font-bold text-emerald-800 underline">
                {s.cta}
              </Link>
            ) : null}
          </li>
        ))}
      </ol>

      {!progress.hasOffer ? (
        <div>
          <p className="text-sm font-semibold mb-2">Todo mundo sabe fazer algo. Ideias para começar:</p>
          <div className="flex flex-wrap gap-2">
            {STARTER_SKILLS.map((skill) => (
              <Link
                key={skill}
                href={`/publicar?tipo=oferta&titulo=${encodeURIComponent(skill)}`}
                className="rounded-full border border-emerald-300 bg-white px-3 py-1 text-xs font-semibold text-emerald-900"
              >
                {skill}
              </Link>
            ))}
          </div>
        </div>
      ) : null}

      {!progress.hasConnection && picks.length ? (
        <div>
          <p className="text-sm font-semibold mb-2">3 trocas para começar agora:</p>
          <ul className="grid gap-2 sm:grid-cols-3">
            {picks.map((m) => (
              <li key={m.post.id} className="rounded-2xl border border-ink/10 bg-white p-3 text-sm">
                <p className="text-[11px] font-bold uppercase text-ink/50">
                  {m.post.post_type === "oferta" ? "Oferta" : "Busca"}
                  {m.score ? ` · ${m.score}%` : ""}
                </p>
                <p className="font-semibold leading-snug">{m.post.title}</p>
                <p className="text-xs text-ink/55 mt-1">{m.reasons[0]}</p>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}
