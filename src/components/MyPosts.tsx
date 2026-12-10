"use client";

import Link from "next/link";
import { useState } from "react";
import { useApp } from "@/lib/app-store";
import { postLifecycle } from "@/lib/lifecycle";

/** Anúncios da própria conta com validade e renovação em 1 clique. */
export function MyPosts({ draftJustSaved = false }: { draftJustSaved?: boolean }) {
  const { me, posts, mode, callRpc, updateOwnPost } = useApp();
  const [flash, setFlash] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  if (!me) return null;
  const mine = posts.filter((p) => p.author_id === me.id);

  async function renew(postId: string) {
    setBusy(postId);
    const res =
      mode === "supabase"
        ? await callRpc("renew_post", { p_post_id: postId })
        : updateOwnPost(postId, { is_active: true });
    setFlash(res.ok ? "Anúncio renovado por mais 30 dias." : res.error || "Não foi possível renovar.");
    setBusy(null);
  }

  return (
    <section id="meus-anuncios" className="bg-white border border-ink/10 rounded-3xl p-6 sm:p-8 mb-6 space-y-3">
      <h2 className="font-bold text-lg">Meus anúncios</h2>
      {draftJustSaved ? (
        <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
          Rascunho salvo. Ele entra na vitrine automaticamente quando sua verificação for aprovada.
        </p>
      ) : null}
      <p className="text-xs text-ink/55">
        Anúncios ficam 30 dias na vitrine. Renove para continuar recebendo propostas; vitrine sem anúncio parado.
      </p>
      {mine.length ? (
        <ul className="space-y-2">
          {mine.map((p) => {
            const life = postLifecycle(p);
            const label =
              life.kind === "rascunho"
                ? "Rascunho · publica quando a verificação for aprovada"
                : life.kind === "expirado"
                  ? "Expirado · fora da vitrine"
                  : life.kind === "inativo"
                    ? "Pausado"
                    : life.daysLeft === null
                      ? "Ativo"
                      : `Ativo · expira em ${life.daysLeft} dia${life.daysLeft === 1 ? "" : "s"}`;
            const canRenew = life.kind === "expirado" || (life.kind === "ativo" && (life.daysLeft ?? 99) <= 7);
            return (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-ink/10 px-3 py-2">
                <div className="min-w-0">
                  <p className="text-sm font-semibold truncate">{p.title}</p>
                  <p className="text-xs text-ink/55">{label}</p>
                </div>
                {canRenew ? (
                  <button
                    type="button"
                    className="btn-secondary text-xs py-1.5"
                    disabled={busy === p.id}
                    onClick={() => renew(p.id)}
                  >
                    {life.kind === "expirado" ? "Reativar por 30 dias" : "Renovar"}
                  </button>
                ) : null}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-sm text-ink/55">
          Nenhum anúncio ainda.{" "}
          <Link href="/publicar?tipo=oferta" className="underline font-semibold">
            Publicar a primeira oferta
          </Link>
        </p>
      )}
      {flash ? <p className="text-sm font-semibold text-emerald-800">{flash}</p> : null}
    </section>
  );
}
