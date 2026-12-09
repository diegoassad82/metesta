"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ConnectModal } from "@/components/ConnectModal";
import { MatchCard } from "@/components/MatchCard";
import { PostCard } from "@/components/PostCard";
import { useApp } from "@/lib/app-store";
import { SUGGESTED_TAGS } from "@/lib/constants";
import { filterPosts, suggestMatches } from "@/lib/matching";
import type { Post } from "@/lib/types";

export default function ExplorarPage() {
  const { me, posts } = useApp();
  const [tab, setTab] = useState<"feed" | "matches">("feed");
  const [q, setQ] = useState("");
  const [type, setType] = useState<"todos" | "oferta" | "busca">("todos");
  const [format, setFormat] = useState<"todos" | "remoto" | "presencial" | "hibrido">("todos");
  const [tag, setTag] = useState("");
  const [growthOnly, setGrowthOnly] = useState(false);
  const [selected, setSelected] = useState<Post | null>(null);

  const feed = useMemo(
    () => filterPosts(posts, { q, type, format, tag, growthOnly }),
    [posts, q, type, format, tag, growthOnly]
  );

  const myPosts = useMemo(
    () => posts.filter((p) => me && p.author_id === me.id),
    [posts, me]
  );

  const matches = useMemo(
    () => suggestMatches(myPosts, posts, me),
    [myPosts, posts, me]
  );

  return (
    <div className="stage-bg min-h-[70vh] px-4 sm:px-6 py-10">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 mb-2">
              Explorar &amp; Matches
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight">
              Oportunidades abertas
            </h1>
            <p className="text-ink/60 mt-2 max-w-xl text-sm leading-relaxed">
              Conecte pessoas reais: ofertas práticas e buscas de validação. Veja o valor acordado em
              TC nos cards e, em Matches Inteligentes, a compatibilidade (0–100%) com o motivo.
            </p>
          </div>
          <Link href="/publicar" className="btn-primary shrink-0">
            + Publicar
          </Link>
        </div>

        <div className="flex gap-2 mb-6">
          <button
            type="button"
            onClick={() => setTab("feed")}
            className={`rounded-xl px-4 py-2 text-sm font-bold transition ${
              tab === "feed" ? "bg-ink text-white" : "bg-white border border-ink/10 text-ink/70"
            }`}
          >
            Feed
          </button>
          <button
            type="button"
            onClick={() => setTab("matches")}
            className={`rounded-xl px-4 py-2 text-sm font-bold transition ${
              tab === "matches" ? "bg-ink text-white" : "bg-white border border-ink/10 text-ink/70"
            }`}
          >
            Matches Inteligentes
          </button>
        </div>

        {tab === "feed" ? (
          <>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-4 bg-white/80 border border-ink/10 rounded-2xl p-4">
              <input
                className="field"
                placeholder="Busca textual"
                value={q}
                onChange={(e) => setQ(e.target.value)}
              />
              <select
                className="field"
                value={type}
                onChange={(e) => setType(e.target.value as typeof type)}
              >
                <option value="todos">Todos</option>
                <option value="oferta">Ofertas</option>
                <option value="busca">Buscas</option>
              </select>
              <select
                className="field"
                value={format}
                onChange={(e) => setFormat(e.target.value as typeof format)}
              >
                <option value="todos">Formato: todos</option>
                <option value="remoto">Remoto</option>
                <option value="presencial">Presencial</option>
                <option value="hibrido">Híbrido</option>
              </select>
              <input
                className="field"
                placeholder="Área ou tag"
                value={tag}
                onChange={(e) => setTag(e.target.value)}
              />
            </div>
            <div className="flex flex-wrap gap-2 mb-3" aria-label="Tags sugeridas">
              {SUGGESTED_TAGS.map((t) => {
                const active = tag.toLowerCase() === t.toLowerCase();
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTag(active ? "" : t)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-bold border transition ${
                      active
                        ? "border-emerald-600 bg-emerald-50 text-emerald-900"
                        : "border-ink/10 bg-white text-ink/70 hover:border-emerald-200"
                    }`}
                  >
                    #{t}
                  </button>
                );
              })}
            </div>
            <div className="mb-8">
              <button
                type="button"
                onClick={() => setGrowthOnly((v) => !v)}
                className={`rounded-xl px-3 py-2 text-xs font-bold border transition ${
                  growthOnly
                    ? "border-emerald-600 bg-emerald-50 text-emerald-900"
                    : "border-ink/10 bg-white text-ink/70 hover:border-emerald-200"
                }`}
                aria-pressed={growthOnly}
              >
                Contribuições de crescimento
              </button>
              <p className="mt-1.5 text-[11px] text-ink/50">
                Mentoria, revisões de currículo/portfólio/pitch, simulação de entrevista e feedbacks
                — junto às demais ofertas e validações.
              </p>
            </div>

            <div className="grid md:grid-cols-2 gap-5">
              {feed.map((post) => (
                <PostCard
                  key={post.id}
                  post={post}
                  onConnect={me && post.author_id !== me.id ? setSelected : undefined}
                />
              ))}
            </div>
            {!feed.length ? (
              <p className="text-center text-ink/50 py-16">Nenhum post com esses filtros.</p>
            ) : null}
          </>
        ) : (
          <div className="space-y-8">
            {!me ? (
              <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-950">
                <Link href="/entrar" className="font-bold underline">
                  Entre
                </Link>{" "}
                para personalizar matches com base no seu perfil e nas suas publicações.
              </div>
            ) : null}
            <div className="grid md:grid-cols-2 gap-6">
              {matches.map((m) => (
                <MatchCard
                  key={m.post.id}
                  match={m}
                  onConnect={me && m.post.author_id !== me.id ? setSelected : undefined}
                />
              ))}
            </div>
            {!matches.length ? (
              <p className="text-center text-ink/50 py-16">
                Publique uma oferta ou busca para gerar matches mais precisos.
              </p>
            ) : null}
          </div>
        )}
      </div>

      <ConnectModal post={selected} onClose={() => setSelected(null)} />
    </div>
  );
}
