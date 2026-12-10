"use client";

import Link from "next/link";
import { BALANCE_CAP } from "@/lib/community";
import { PostCard } from "@/components/PostCard";
import { TestacoinsBadge } from "@/components/TestacoinsBadge";
import { TestacoinsNotice } from "@/components/TestacoinsNotice";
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

  return (
    <div className="stage-bg min-h-[70vh] py-8 sm:py-10 pb-24 lg:pb-10">
      <div className="page-shell max-w-4xl mx-auto min-w-0">
        <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 mb-2">
          Perfil &amp; Carteira
        </p>
        <div className="rounded-3xl border border-ink/10 bg-white p-6 sm:p-8 shadow-sm mb-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="font-display text-3xl font-extrabold tracking-tight">
                {me.full_name}
              </h1>
              <p className="text-sm text-ink/60 mt-1">
                {[me.city, me.state_uf].filter(Boolean).join(" / ") || "Brasil"} · {me.acting_type}
                {" · "}
                {me.role === "admin" ? "Moderação" : "Membro · Contratante e Contratado"}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <TestacoinsBadge amount={me.testacoins_balance} label="Saldo" />
                <span className="inline-flex items-center rounded-lg border border-ink/10 bg-surface px-2.5 py-1 text-xs font-bold text-ink/70">
                  ★ {me.reputation_avg.toFixed(1)} · {me.reputation_count} avaliações
                </span>
              </div>
              <p className="mt-2 text-xs text-ink/55">
                Teto de saldo: {BALANCE_CAP} TC. O excedente vai para o{" "}
                <Link href="/comunidade" className="underline font-semibold">
                  Fundo Comunitário
                </Link>
                , que patrocina a primeira troca de quem chega.
              </p>
            </div>
            <div className="flex flex-col gap-2">
              <Link href="/conta" className="btn-secondary text-sm py-2">
                Editar perfil
              </Link>
              <Link href={`/perfil/${me.id}`} className="btn-ghost text-sm py-2">
                Ver perfil público
              </Link>
            </div>
          </div>
          {me.bio ? <p className="mt-5 text-ink/70 leading-relaxed">{me.bio}</p> : null}
        </div>

        <section className="mb-10">
          <h2 className="font-display text-xl font-bold mb-3">Carteira de TestaCoins</h2>
          <TestacoinsNotice compact />
          <div className="mt-3 space-y-2">
            {ledger.map((e) => (
              <article
                key={e.id}
                className="rounded-xl border border-ink/10 bg-white px-4 py-3 flex flex-wrap items-center justify-between gap-2"
              >
                <div>
                  <p className="text-sm font-semibold text-ink">
                    {e.entry_type === "credito"
                      ? "Entrada +"
                      : e.entry_type === "debito"
                        ? "Saída −"
                        : "Ajuste"}
                    {e.amount} TC
                  </p>
                  <p className="text-xs text-ink/55">{e.description}</p>
                </div>
                <p className="text-xs font-bold text-amber-800">saldo {e.balance_after}</p>
              </article>
            ))}
            {!ledger.length ? (
              <p className="text-sm text-ink/50">
                Sem movimentações ainda. Conclua trocas com valor acordado para gerar extrato.
              </p>
            ) : null}
          </div>
        </section>

        <h2 className="font-display text-xl font-bold mb-4">Suas publicações</h2>
        <div className="grid md:grid-cols-2 gap-4 mb-10">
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
          <p className="text-ink/50 text-sm mb-10">
            Nenhuma publicação ativa.{" "}
            <Link href="/publicar" className="font-bold text-emerald-700 underline">
              Publicar agora
            </Link>
          </p>
        ) : null}

        <h2 className="font-display text-xl font-bold mb-4">Avaliações recebidas</h2>
        <div className="space-y-3">
          {received.map((r) => (
            <article key={r.id} className="rounded-2xl border border-ink/10 bg-white p-4">
              <p className="font-bold text-amber-700">★ {r.rating}</p>
              <p className="text-sm text-ink/70 mt-1 leading-relaxed">{r.comment}</p>
              <div className="mt-2 flex flex-wrap gap-2 text-[11px] font-semibold">
                {r.had_voluntary_gratification ? (
                  <span className="rounded-md bg-amber-50 text-amber-800 px-2 py-0.5">
                    Gratificação voluntária
                  </span>
                ) : null}
                {r.interest_in_job_or_partnership ? (
                  <span className="rounded-md bg-emerald-50 text-emerald-800 px-2 py-0.5">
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
