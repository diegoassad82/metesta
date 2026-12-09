"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { PostCard } from "@/components/PostCard";
import { useDemo } from "@/lib/demo-store";

export default function PerfilPage() {
  const params = useParams<{ id: string }>();
  const { profiles, posts, reviews, me } = useDemo();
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
  const received = reviews.filter((r) => r.reviewee_id === profile.id);

  return (
    <div className="stage-bg min-h-[70vh] px-4 sm:px-6 py-10">
      <div className="max-w-4xl mx-auto">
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
            </div>
            <div className="text-right">
              <p className="text-2xl font-extrabold text-amber-700">
                ★ {profile.reputation_avg.toFixed(1)}
              </p>
              <p className="text-xs text-ink/50">{profile.reputation_count} avaliações</p>
              <p className="mt-2 text-xs font-semibold rounded-full bg-emerald-50 text-emerald-800 px-2 py-1 inline-block">
                Docs: {profile.verification_status}
              </p>
            </div>
          </div>
          {profile.bio ? (
            <p className="mt-5 text-ink/70 leading-relaxed">{profile.bio}</p>
          ) : null}
          {me?.id === profile.id ? (
            <Link href="/conta" className="inline-block mt-4 text-sm font-bold text-emerald-700 underline">
              Editar perfil
            </Link>
          ) : null}
        </div>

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
