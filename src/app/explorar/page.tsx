"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ConnectModal } from "@/components/ConnectModal";
import { MatchCard } from "@/components/MatchCard";
import { PostCard } from "@/components/PostCard";
import { RelampagoNotice } from "@/components/RelampagoNotice";
import { SolverRanking } from "@/components/SolverRanking";
import { useApp } from "@/lib/app-store";
import { SUGGESTED_TAGS } from "@/lib/constants";
import {
  DYNAMIC_KIND_LABELS,
  rankSolvers,
  recipientsForRelampago,
  type DynamicKind,
} from "@/lib/dynamics";
import { FEATURED_SHORTCUTS } from "@/lib/focus-areas";
import { filterPosts, suggestMatches } from "@/lib/matching";
import type { Post } from "@/lib/types";

export default function ExplorarPage() {
  const { me, posts, profiles, connections, reviews } = useApp();
  const [tab, setTab] = useState<"feed" | "matches">("feed");
  const [q, setQ] = useState("");
  const [type, setType] = useState<"todos" | "oferta" | "busca">("todos");
  const [format, setFormat] = useState<"todos" | "remoto" | "presencial" | "hibrido">("todos");
  const [tag, setTag] = useState("");
  const [growthOnly, setGrowthOnly] = useState(false);
  const [dynamicKind, setDynamicKind] = useState<"todos" | DynamicKind>("todos");
  const [availableNowOnly, setAvailableNowOnly] = useState(false);
  const [urgentOnly, setUrgentOnly] = useState(false);
  const [reverseAuctionOnly, setReverseAuctionOnly] = useState(false);
  const [selected, setSelected] = useState<Post | null>(null);

  const feed = useMemo(
    () =>
      filterPosts(posts, {
        q,
        type,
        format,
        tag,
        growthOnly,
        dynamicKind,
        availableNowOnly,
        urgentOnly,
        reverseAuctionOnly,
      }),
    [posts, q, type, format, tag, growthOnly, dynamicKind, availableNowOnly, urgentOnly, reverseAuctionOnly]
  );

  const myPosts = useMemo(
    () => posts.filter((p) => me && p.author_id === me.id),
    [posts, me]
  );

  const matches = useMemo(
    () => suggestMatches(myPosts, posts, me),
    [myPosts, posts, me]
  );

  const solvers = useMemo(
    () =>
      rankSolvers({
        profiles,
        posts,
        connections,
        reviews,
        limit: 5,
      }),
    [profiles, posts, connections, reviews]
  );

  const relampagoForMe = useMemo(() => {
    if (!me) return [];
    return posts.filter((p) => {
      if (!p.is_active || p.dynamic_kind !== "relampago") return false;
      return recipientsForRelampago(p, [me], 1).some((r) => r.id === me.id);
    });
  }, [posts, me]);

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
              Pessoas reais para entregas práticas: validação de ideias, ajuda com agentes de IA,
              design, planilhas, atendimento, mentoria e muito mais — sem engessar o palco.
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
          <div className="grid lg:grid-cols-[1fr_260px] gap-8 items-start">
            <div>
              {me ? <RelampagoNotice posts={relampagoForMe} /> : null}

              <div className="mb-5" aria-label="Atalhos de área">
                <p className="text-xs font-bold uppercase tracking-wider text-ink/50 mb-2">
                  Atalhos — IA em destaque, palco amplo
                </p>
                <div className="flex flex-wrap gap-2">
                  {FEATURED_SHORTCUTS.map((s) => {
                    const active = tag.toLowerCase() === s.tag.toLowerCase();
                    return (
                      <button
                        key={s.id}
                        type="button"
                        title={s.hint}
                        onClick={() => setTag(active ? "" : s.tag)}
                        className={`rounded-xl px-3 py-2 text-xs font-bold border transition ${
                          active
                            ? "border-emerald-600 bg-emerald-50 text-emerald-900"
                            : s.highlight
                              ? "border-amber-300 bg-amber-50 text-amber-950 hover:border-amber-400"
                              : "border-ink/10 bg-white text-ink/70 hover:border-emerald-200"
                        }`}
                      >
                        {s.label}
                      </button>
                    );
                  })}
                </div>
              </div>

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
                <select
                  className="field"
                  value={dynamicKind}
                  onChange={(e) => setDynamicKind(e.target.value as typeof dynamicKind)}
                  aria-label="Dinâmica"
                >
                  <option value="todos">Dinâmica: todas</option>
                  <option value="relampago">{DYNAMIC_KIND_LABELS.relampago}</option>
                  <option value="desafio">{DYNAMIC_KIND_LABELS.desafio}</option>
                  <option value="padrao">{DYNAMIC_KIND_LABELS.padrao}</option>
                </select>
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
              <div className="mb-8 flex flex-wrap gap-2 items-start">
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
                <button
                  type="button"
                  onClick={() => setAvailableNowOnly((v) => !v)}
                  className={`rounded-xl px-3 py-2 text-xs font-bold border transition ${
                    availableNowOnly
                      ? "border-emerald-600 bg-emerald-50 text-emerald-900"
                      : "border-ink/10 bg-white text-ink/70 hover:border-emerald-200"
                  }`}
                  aria-pressed={availableNowOnly}
                >
                  Disponíveis agora
                </button>
                <button
                  type="button"
                  onClick={() => setUrgentOnly((v) => !v)}
                  className={`rounded-xl px-3 py-2 text-xs font-bold border transition ${
                    urgentOnly
                      ? "border-amber-500 bg-amber-50 text-amber-950"
                      : "border-ink/10 bg-white text-ink/70 hover:border-amber-200"
                  }`}
                  aria-pressed={urgentOnly}
                >
                  Janela urgente
                </button>
                <button
                  type="button"
                  onClick={() => setReverseAuctionOnly((v) => !v)}
                  className={`rounded-xl px-3 py-2 text-xs font-bold border transition ${
                    reverseAuctionOnly
                      ? "border-ink bg-ink text-white"
                      : "border-ink/10 bg-white text-ink/70 hover:border-ink/30"
                  }`}
                  aria-pressed={reverseAuctionOnly}
                >
                  Leilão reverso
                </button>
                <p className="basis-full mt-1 text-[11px] text-ink/50">
                  Mentoria, revisões, validação de ideias e agentes — no mesmo feed das demais
                  frentes práticas.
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
            </div>

            <aside className="lg:sticky lg:top-24 space-y-4">
              <SolverRanking ranks={solvers} />
            </aside>
          </div>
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
