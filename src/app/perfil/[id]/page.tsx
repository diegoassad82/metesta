"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { PostCard } from "@/components/PostCard";
import { TestacoinsBadge } from "@/components/TestacoinsBadge";
import { TestacoinsNotice } from "@/components/TestacoinsNotice";
import { LaunchBadges } from "@/components/LaunchBadges";
import { useApp } from "@/lib/app-store";
import { computeProfileSeals, SEAL_CHIP_CLASS } from "@/lib/dynamics";

export default function PerfilPage() {
  const params = useParams<{ id: string }>();
  const { profiles, posts, reviews, connections, me, testacoinLedger, isAdmin } = useApp();
  const profile = profiles.find((p) => p.id === params.id);

  if (!profile) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-bold mb-3">Perfil não encontrado</h1>
        <Link href="/explorar" className="btn-primary">
          Voltar ao explorar
        </Link>
      </div>
    );
  }

  const userPosts = posts.filter((p) => p.author_id === profile.id && p.is_active);
  const received = reviews.filter(
    (r) => r.reviewee_id === profile.id && (isAdmin || !r.is_hidden)
  );
  const seals = computeProfileSeals({
    profile,
    connections,
    reviews,
  });
  const ledger = testacoinLedger
    .filter((e) => e.profile_id === profile.id)
    .sort((a, b) => (a.created_at < b.created_at ? 1 : -1))
    .slice(0, 8);
  const isMe = me?.id === profile.id;

  return (
    <div className="stage-bg min-h-[70vh] py-8 sm:py-10">
      <div className="page-shell max-w-4xl mx-auto min-w-0">
        <div className="rounded-3xl border border-ink/10 bg-white p-6 sm:p-8 shadow-sm mb-8">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 mb-2">
                Perfil público
              </p>
              <h1 className="font-display text-3xl font-extrabold tracking-tight">
                {profile.full_name}
              </h1>
              <p className="text-sm text-ink/60 mt-1">
                {[profile.city, profile.state_uf].filter(Boolean).join(" / ") || "Brasil"} ·{" "}
                {profile.acting_type}
              </p>
              <div className="mt-3">
                <TestacoinsBadge amount={profile.testacoins_balance} label="Saldo" />
              </div>
            </div>
            <div className="text-right">
              <p className="text-2xl font-extrabold text-amber-700">
                ★ {profile.reputation_avg.toFixed(1)}
              </p>
              <p className="text-xs text-ink/50">{profile.reputation_count} avaliações</p>
              {profile.no_show_count ? (
                <p className="mt-1 text-xs font-semibold text-red-700">
                  {profile.no_show_count} falta{profile.no_show_count === 1 ? "" : "s"} confirmada
                  {profile.no_show_count === 1 ? "" : "s"}
                </p>
              ) : null}
              <p className="mt-2 text-xs font-semibold rounded-full bg-emerald-50 text-emerald-800 px-2 py-1 inline-block">
                Docs: {profile.verification_status}
              </p>
            </div>
          </div>
          <div className="mt-4">
            <LaunchBadges profile={profile} />
          </div>
          {seals.length ? (
            <div className="mt-4 flex flex-wrap gap-1.5" aria-label="Selos do perfil">
              {seals.map((s) => (
                <span
                  key={s.id}
                  className={`chip ${SEAL_CHIP_CLASS[s.id]}`}
                >
                  {s.label}
                </span>
              ))}
            </div>
          ) : null}
          {profile.bio ? (
            <p className="mt-5 text-ink/70 leading-relaxed">{profile.bio}</p>
          ) : null}
          {isMe ? (
            <Link href="/conta" className="inline-block mt-4 text-sm font-bold text-emerald-700 underline">
              Editar perfil
            </Link>
          ) : null}
        </div>

        {isMe ? (
          <section className="mb-10">
            <h2 className="font-display text-xl font-bold mb-3">Extrato de TestaCoins</h2>
            <TestacoinsNotice compact />
            <div className="mt-3 space-y-2">
              {ledger.map((e) => (
                <article
                  key={e.id}
                  className="rounded-xl border border-ink/10 bg-white px-4 py-3 flex flex-wrap items-center justify-between gap-2"
                >
                  <div>
                    <p className="text-sm font-semibold text-ink">
                      {e.entry_type === "credito" ? "Entrada +" : e.entry_type === "debito" ? "Saída −" : "Ajuste"}
                      {e.amount} TC
                    </p>
                    <p className="text-xs text-ink/55">{e.description}</p>
                  </div>
                  <p className="text-xs font-bold text-amber-800">saldo {e.balance_after}</p>
                </article>
              ))}
              {!ledger.length ? (
                <p className="text-sm text-ink/50">Sem movimentações ainda.</p>
              ) : null}
            </div>
          </section>
        ) : null}

        <h2 className="font-display text-xl font-bold mb-4">Publicações ativas</h2>
        <div className="grid md:grid-cols-2 gap-4 mb-10">
          {userPosts.map((p) => (
            <PostCard key={p.id} post={p} />
          ))}
        </div>
        {!userPosts.length ? (
          <p className="text-ink/50 text-sm mb-10">Nenhuma publicação ativa.</p>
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
                {r.reviewer ? (
                  <span className="text-ink/45">por {r.reviewer.full_name}</span>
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
