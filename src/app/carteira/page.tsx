"use client";

import Link from "next/link";
import { BALANCE_CAP } from "@/lib/community";
import { initials, PostCard } from "@/components/PostCard";
import { CoinIcon } from "@/components/TestacoinsBadge";
import { TestacoinsHint } from "@/components/TestacoinsNotice";
import { LaunchBadges } from "@/components/LaunchBadges";
import { ValueSummaryCard } from "@/components/ValueSummaryCard";
import { useApp } from "@/lib/app-store";

/** Tela 5 do protótipo: Perfil & Carteira */
export default function CarteiraPage() {
  const { me, posts, reviews, myLedger, ready, updateOwnPost, isAdmin } = useApp();

  if (!ready) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center text-ink/50">
        Carregando…
      </div>
    );
  }

  if (!me) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center">
        <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 mb-2">
          Perfil &amp; Carteira
        </p>
        <h1 className="font-display text-2xl font-bold mb-3">Entre para ver seu saldo</h1>
        <p className="text-ink/60 mb-6 text-sm leading-relaxed">
          Aqui ficam seu perfil, reputação, saldo de TestaCoins e o extrato das trocas acordadas.
        </p>
        <Link href="/entrar" className="btn-primary">
          Entrar
        </Link>
      </div>
    );
  }

  const userPosts = posts.filter((p) => p.author_id === me.id && p.is_active);
  const received = reviews.filter((r) => r.reviewee_id === me.id && (isAdmin || !r.is_hidden));
  const ledger = myLedger.slice(0, 12);

  const verificationChip =
    me.verification_status === "verificado"
      ? { label: "✓ Verificado", cls: "chip-verified" }
      : me.verification_status === "pendente"
        ? { label: "Verificação em análise", cls: "chip-urgent" }
        : { label: "Verificação pendente", cls: "chip-urgent" };

  return (
    <div className="min-h-[70vh] py-8 sm:py-10 pb-24 lg:pb-10">
      <div className="page-shell max-w-4xl mx-auto min-w-0 space-y-5">
        <p className="text-xs font-extrabold uppercase tracking-[0.1em] text-emerald-700">
          Perfil &amp; Carteira
        </p>
        <div className="card flex flex-wrap items-center gap-5 p-6 sm:p-7">
          <span
            className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-2xl font-extrabold text-emerald-800 sm:h-[72px] sm:w-[72px]"
            aria-hidden
          >
            {initials(me.full_name)}
          </span>
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl break-words">{me.full_name}</h1>
            <p className="mt-1 text-sm text-slate-500">
              {[me.city, me.state_uf].filter(Boolean).join(", ") || "Brasil"} ·{" "}
              {me.role === "admin" ? "Moderação" : "Contratante e Contratado"}
            </p>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              <span className={`chip ${verificationChip.cls}`}>{verificationChip.label}</span>
              {me.reputation_count === 0 ? <span className="chip chip-new">Novo membro</span> : null}
            </div>
            <div className="mt-2">
              <LaunchBadges profile={me} />
            </div>
          </div>
          <div className="flex w-full flex-col gap-1 sm:w-auto">
            <Link
              href="/conta"
              className="inline-flex min-h-11 items-center justify-center rounded-xl bg-ink px-5 text-sm font-bold text-white transition hover:bg-slate-800"
            >
              Editar perfil
            </Link>
            <Link href={`/perfil/${me.id}`} className="btn-ghost text-sm text-emerald-700">
              Ver perfil público
            </Link>
          </div>
          {me.bio ? <p className="w-full text-[15px] leading-relaxed text-slate-600">{me.bio}</p> : null}
        </div>

        <div className="grid gap-5 md:grid-cols-[1.2fr_1fr]">
          <div className="card flex flex-col gap-2 border-amber-200 bg-amber-50 p-6">
            <div className="flex items-center gap-1.5">
              <p className="text-xs font-extrabold uppercase tracking-[0.1em] text-amber-700">Saldo</p>
              <TestacoinsHint />
            </div>
            <p className="flex items-center gap-3">
              <CoinIcon size={44} />
              <span aria-hidden className="text-[44px] font-extrabold leading-none tracking-tight">
                {me.testacoins_balance}
              </span>
              <span aria-hidden className="text-base font-bold text-amber-900">
                TestaCoins
              </span>
              <span className="sr-only">{`${me.testacoins_balance} TestaCoins`}</span>
            </p>
            <p className="text-[13px] leading-relaxed text-amber-900">
              {me.verification_status === "verificado"
                ? `Teto de ${BALANCE_CAP} TC. O excedente vai para o `
                : `Verifique seu perfil para ganhar TestaCoins de boas-vindas. Teto de ${BALANCE_CAP} TC; o excedente vai para o `}
              <Link href="/comunidade" className="font-bold underline">
                Fundo Comunitário
              </Link>
              .
            </p>
          </div>
          <div className="card flex flex-col gap-2 p-6">
            <p className="text-xs font-extrabold uppercase tracking-[0.1em] text-emerald-700">Reputação</p>
            <p className="flex items-baseline gap-2">
              <span className="text-[44px] font-extrabold leading-none tracking-tight">
                {me.reputation_count ? `★ ${me.reputation_avg.toFixed(1).replace(".", ",")}` : "—"}
              </span>
              <span className="text-sm text-slate-500">
                {me.reputation_count} {me.reputation_count === 1 ? "avaliação" : "avaliações"}
              </span>
            </p>
            <p className="text-[13px] text-slate-500">
              {me.reputation_count ? "Média das avaliações das suas trocas." : "Conclua sua primeira troca para começar."}
            </p>
          </div>
        </div>

        <ValueSummaryCard />

        <section className="card p-6">
          <h2 className="text-lg font-extrabold">Carteira de TestaCoins</h2>
          <p className="text-sm text-slate-500">Extrato das trocas concluídas.</p>
          <ul className="mt-3">
            {ledger.map((e) => {
              const credit = e.entry_type === "credito";
              const debit = e.entry_type === "debito";
              return (
                <li key={e.id} className="flex items-center gap-3 border-t border-slate-100 py-3">
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl font-extrabold ${
                      credit ? "bg-green-100 text-green-800" : debit ? "bg-red-100 text-red-800" : "bg-slate-100 text-slate-600"
                    }`}
                    aria-hidden
                  >
                    {credit ? "+" : debit ? "−" : "±"}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold break-words">{e.description}</p>
                    <p className="text-xs text-slate-500">
                      {credit ? "Entrada" : debit ? "Saída" : "Ajuste"} · saldo depois: {e.balance_after} TC
                    </p>
                  </div>
                  <b className={credit ? "text-green-800" : debit ? "text-red-800" : "text-slate-700"}>
                    {credit ? "+" : debit ? "−" : ""}
                    {e.amount} TC
                  </b>
                </li>
              );
            })}
          </ul>
          {!ledger.length ? (
            <p className="mt-2 text-sm text-slate-500">
              Sem movimentações ainda. Conclua trocas com valor acordado para gerar extrato.
            </p>
          ) : null}
        </section>

        <div className="flex items-center justify-between gap-3 pt-3">
          <h2 className="text-lg font-extrabold">Suas publicações</h2>
          <Link href="/publicar" className="btn-primary px-4 py-2 text-sm">
            + Publicar
          </Link>
        </div>
        <div className="grid md:grid-cols-2 gap-4">
          {userPosts.map((p) => (
            <div key={p.id} className="space-y-2">
              <PostCard post={p} />
              <button
                type="button"
                className="btn-ghost text-xs"
                onClick={() => updateOwnPost(p.id, { is_active: false })}
              >
                Pausar publicação
              </button>
            </div>
          ))}
        </div>
        {!userPosts.length ? (
          <p className="card p-5 text-sm text-slate-500">Nenhuma publicação ativa.</p>
        ) : null}

        <h2 className="pt-3 text-lg font-extrabold">Avaliações recebidas</h2>
        <div className="space-y-3">
          {received.map((r) => (
            <article key={r.id} className="card p-5">
              <p className="font-bold text-amber-700">★ {r.rating}</p>
              <p className="text-sm text-ink/70 mt-1 leading-relaxed">{r.comment}</p>
              <div className="mt-2 flex flex-wrap gap-2 text-[11px] font-semibold">
                {r.had_voluntary_gratification ? (
                  <span className="chip chip-rating">
                    Gratificação voluntária
                  </span>
                ) : null}
                {r.interest_in_job_or_partnership ? (
                  <span className="chip chip-oferta">
                    Interesse em emprego/parceria
                  </span>
                ) : null}
              </div>
            </article>
          ))}
        </div>
        {!received.length ? (
          <p className="text-ink/50 text-sm">Ainda sem avaliações.</p>
        ) : null}
      </div>
    </div>
  );
}
