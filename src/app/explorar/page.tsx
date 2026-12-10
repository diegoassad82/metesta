"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ConnectModal } from "@/components/ConnectModal";
import { EmptyState } from "@/components/EmptyState";
import { FieldHint } from "@/components/FieldHint";
import { FirstExchangeGuide } from "@/components/FirstExchangeGuide";
import { MatchCard } from "@/components/MatchCard";
import { PostCard } from "@/components/PostCard";
import { RelampagoNotice } from "@/components/RelampagoNotice";
import { SmartAutocomplete } from "@/components/SmartAutocomplete";
import { SolverRanking } from "@/components/SolverRanking";
import { useApp } from "@/lib/app-store";
import { fetchInterestMatch } from "@/lib/ai/client";
import {
  DYNAMIC_KIND_LABELS,
  rankSolvers,
  recipientsForRelampago,
  type DynamicKind,
} from "@/lib/dynamics";
import { FIELD_HINTS } from "@/lib/focus-areas";
import { filterPosts, suggestMatches } from "@/lib/matching";
import type { MatchResult, Post } from "@/lib/types";

export default function ExplorarPage() {
  const { me, posts, profiles, connections, reviews, ready } = useApp();
  const [tab, setTab] = useState<"feed" | "matches">("feed");
  const [q, setQ] = useState("");
  const [type, setType] = useState<"todos" | "oferta" | "busca">("todos");
  const [format, setFormat] = useState<"todos" | "remoto" | "presencial" | "hibrido">("todos");
  const [tagFilters, setTagFilters] = useState<string[]>([]);
  const [growthOnly, setGrowthOnly] = useState(false);
  const [dynamicKind, setDynamicKind] = useState<"todos" | DynamicKind>("todos");
  const [availableNowOnly, setAvailableNowOnly] = useState(false);
  const [urgentOnly, setUrgentOnly] = useState(false);
  const [reverseAuctionOnly, setReverseAuctionOnly] = useState(false);
  const [selected, setSelected] = useState<Post | null>(null);
  const [enrichedMatches, setEnrichedMatches] = useState<MatchResult[]>([]);

  const tag = tagFilters[0] || "";
  const tagCorpus = useMemo(
    () => posts.flatMap((p) => [p.title, p.category, ...p.tags]).slice(0, 40),
    [posts]
  );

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

  useEffect(() => {
    if (tab !== "matches" || !me || !matches.length) {
      setEnrichedMatches(matches);
      return;
    }
    let cancelled = false;
    const ac = new AbortController();
    (async () => {
      const next: MatchResult[] = [];
      for (const m of matches.slice(0, 8)) {
        const interest = await fetchInterestMatch(
          {
            title: m.post.title,
            description: m.post.description,
            category: m.post.category,
            tags: m.post.tags,
            interests: myPosts.flatMap((p) => p.tags),
            profileBio: me.bio || "",
          },
          ac.signal
        );
        if (cancelled) return;
        const reasons = [
          ...interest.reasons.slice(0, 2),
          ...m.reasons.filter((r) => !interest.reasons.includes(r)).slice(0, 2),
        ];
        next.push({
          ...m,
          score: Math.round(m.score * 0.7 + interest.score * 0.3),
          reasons: reasons.length ? reasons : m.reasons,
        });
      }
      // restante sem enrich
      for (const m of matches.slice(8)) next.push(m);
      if (!cancelled) setEnrichedMatches(next);
    })();
    return () => {
      cancelled = true;
      ac.abort();
    };
  }, [tab, matches, me, myPosts]);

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
    <div className="stage-bg min-h-[70vh] py-8 sm:py-10">
      <div className="page-shell min-w-0">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6 sm:mb-8">
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 mb-2">
              Explorar &amp; Matches
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight break-words">
              Oportunidades abertas
            </h1>
            <p className="text-ink/60 mt-2 max-w-xl text-sm leading-relaxed">
              Pessoas reais para entregas práticas — validação de ideias, agentes de IA, design,
              planilhas, atendimento, mentoria e mais.
            </p>
          </div>
          <Link href="/publicar" className="btn-primary shrink-0 w-full sm:w-auto">
            + Publicar
          </Link>
        </div>

        <FirstExchangeGuide />

        <div className="flex gap-2 mb-6 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setTab("feed")}
            className={`min-h-11 rounded-xl px-4 py-2 text-sm font-bold transition shrink-0 ${
              tab === "feed" ? "bg-ink text-white" : "bg-white border border-ink/10 text-ink/70"
            }`}
          >
            Feed
          </button>
          <button
            type="button"
            onClick={() => setTab("matches")}
            className={`min-h-11 rounded-xl px-4 py-2 text-sm font-bold transition shrink-0 ${
              tab === "matches" ? "bg-ink text-white" : "bg-white border border-ink/10 text-ink/70"
            }`}
          >
            Matches Inteligentes
          </button>
        </div>

        {!ready ? (
          <EmptyState tone="loading" title="Carregando oportunidades…" />
        ) : tab === "feed" ? (
          <div className="grid lg:grid-cols-[1fr_260px] gap-8 items-start min-w-0">
            <div className="min-w-0">
              {me ? <RelampagoNotice posts={relampagoForMe} /> : null}

              <div className="grid sm:grid-cols-2 gap-3 mb-4 bg-white/80 border border-ink/10 rounded-2xl p-4">
                <div className="sm:col-span-2 min-w-0">
                  <label className="label" htmlFor="explorar-q">
                    Busca
                  </label>
                  <input
                    id="explorar-q"
                    className="field"
                    placeholder="Ex.: agente de follow-up"
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                    aria-describedby="explorar-search-hint"
                  />
                  <FieldHint id="explorar-search-hint">{FIELD_HINTS.search}</FieldHint>
                </div>
                <select
                  className="field"
                  value={type}
                  onChange={(e) => setType(e.target.value as typeof type)}
                  aria-label="Tipo"
                >
                  <option value="todos">Todos</option>
                  <option value="oferta">Ofertas</option>
                  <option value="busca">Buscas</option>
                </select>
                <select
                  className="field"
                  value={format}
                  onChange={(e) => setFormat(e.target.value as typeof format)}
                  aria-label="Formato"
                >
                  <option value="todos">Formato: todos</option>
                  <option value="remoto">Remoto</option>
                  <option value="presencial">Presencial</option>
                  <option value="hibrido">Híbrido</option>
                </select>
                <select
                  className="field sm:col-span-2"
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

              <div className="mb-4">
                <SmartAutocomplete
                  values={tagFilters}
                  onChange={(next) => setTagFilters(next.slice(0, 1))}
                  maxItems={1}
                  label="Filtrar por tag / área"
                  placeholder="Digite uma área"
                  hint="Uma tag por vez no filtro. Ex.: 'Validação de Ideias' ou 'Planilhas'."
                  corpus={tagCorpus}
                />
              </div>

              <div className="mb-8 flex flex-wrap gap-2 items-start">
                <button
                  type="button"
                  onClick={() => setGrowthOnly((v) => !v)}
                  className={`min-h-11 rounded-xl px-3 py-2 text-xs font-bold border transition ${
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
                  className={`min-h-11 rounded-xl px-3 py-2 text-xs font-bold border transition ${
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
                  className={`min-h-11 rounded-xl px-3 py-2 text-xs font-bold border transition ${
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
                  className={`min-h-11 rounded-xl px-3 py-2 text-xs font-bold border transition ${
                    reverseAuctionOnly
                      ? "border-ink bg-ink text-white"
                      : "border-ink/10 bg-white text-ink/70 hover:border-ink/30"
                  }`}
                  aria-pressed={reverseAuctionOnly}
                >
                  Leilão reverso
                </button>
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
                <EmptyState
                  title="Nenhum post com esses filtros"
                  description="Ajuste a busca ou publique uma oportunidade no palco."
                  action={
                    <Link href="/publicar" className="btn-primary">
                      Publicar
                    </Link>
                  }
                />
              ) : null}
            </div>

            <aside className="lg:sticky lg:top-24 space-y-4 min-w-0">
              <SolverRanking ranks={solvers} />
            </aside>
          </div>
        ) : (
          <div className="space-y-8 min-w-0">
            {!me ? (
              <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-950">
                <Link href="/entrar" className="font-bold underline">
                  Entre
                </Link>{" "}
                para personalizar matches com base no seu perfil e nas suas publicações.
              </div>
            ) : null}
            <FieldHint id="matches-hint">
              Compatibilidade cruza título, tags e interesses. Ex.: “Combina porque você trabalha
              com Planilhas e esta demonstração envolve Planilhas.”
            </FieldHint>
            <div className="grid md:grid-cols-2 gap-6">
              {(enrichedMatches.length ? enrichedMatches : matches).map((m) => (
                <MatchCard
                  key={m.post.id}
                  match={m}
                  onConnect={me && m.post.author_id !== me.id ? setSelected : undefined}
                />
              ))}
            </div>
            {!matches.length ? (
              <EmptyState
                title="Sem matches ainda"
                description="Publique uma oferta ou busca para gerar matches mais precisos."
                action={
                  <Link href="/publicar" className="btn-primary">
                    Publicar
                  </Link>
                }
              />
            ) : null}
          </div>
        )}
      </div>

      <ConnectModal post={selected} onClose={() => setSelected(null)} />
    </div>
  );
}
