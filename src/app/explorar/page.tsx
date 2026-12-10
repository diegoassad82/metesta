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
    <div className="min-h-[70vh] py-8 sm:py-10">
      <div className="page-shell min-w-0">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6 sm:mb-8">
          <div className="min-w-0">
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 mb-2">
              Explorar &amp; Matches
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight break-words">
              Oportunidades abertas
            </h1>
            <p className="text-slate-600 mt-2 max-w-xl text-[15px] leading-relaxed">
              Pessoas reais para entregas práticas: validação de ideias, agentes de IA, design,
              planilhas, atendimento, mentoria e mais.
            </p>
          </div>
          <Link href="/publicar" className="btn-primary shrink-0 w-full sm:w-auto">
            + Publicar
          </Link>
        </div>

        <FirstExchangeGuide />

        <div className="mb-6 inline-flex gap-1 rounded-2xl bg-slate-200/70 p-1" role="group" aria-label="Modo de visualização">
          {(
            [
              ["feed", "Feed"],
              ["matches", "Matches Inteligentes"],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              aria-pressed={tab === id}
              className={`min-h-10 rounded-xl px-4 text-sm font-bold transition ${
                tab === id ? "bg-white text-ink shadow-sm" : "text-slate-600 hover:text-ink"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {!ready ? (
          <EmptyState tone="loading" title="Carregando oportunidades…" />
        ) : tab === "feed" ? (
          <div className="grid lg:grid-cols-[1fr_260px] gap-8 items-start min-w-0">
            <div className="min-w-0">
              {me ? <RelampagoNotice posts={relampagoForMe} /> : null}

              <div className="card mb-6 space-y-4 p-4 sm:p-5">
                <div className="relative min-w-0">
                  <label className="sr-only" htmlFor="explorar-q">
                    Busca
                  </label>
                  <svg className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
                    <circle cx="11" cy="11" r="7" />
                    <path d="M20 20l-3.5-3.5" />
                  </svg>
                  <input
                    id="explorar-q"
                    className="field pl-11"
                    placeholder="Buscar talento, ideia ou área. Ex.: agente de follow-up"
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                  />
                </div>
                <div className="grid gap-2 sm:grid-cols-3">
                  <select
                    className="field"
                    value={type}
                    onChange={(e) => setType(e.target.value as typeof type)}
                    aria-label="Tipo"
                  >
                    <option value="todos">Ofertas e buscas</option>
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
                <SmartAutocomplete
                  values={tagFilters}
                  onChange={(next) => setTagFilters(next.slice(0, 1))}
                  maxItems={1}
                  label="Filtrar por tag / área"
                  placeholder="Digite uma área"
                  hint="Uma tag por vez. Ex.: 'Validação de Ideias' ou 'Planilhas'."
                  corpus={tagCorpus}
                />
                <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-4">
                  {(
                    [
                      ["Contribuições de crescimento", growthOnly, setGrowthOnly, "chip-dynamic"],
                      ["Disponíveis agora", availableNowOnly, setAvailableNowOnly, "chip-live"],
                      ["Janela urgente", urgentOnly, setUrgentOnly, "chip-urgent"],
                      ["Leilão reverso", reverseAuctionOnly, setReverseAuctionOnly, "chip-dynamic"],
                    ] as const
                  ).map(([label, on, set, cls]) => (
                    <button
                      key={label}
                      type="button"
                      onClick={() => set((v: boolean) => !v)}
                      aria-pressed={on}
                      className={`chip h-9 px-3.5 transition ${
                        on ? `${cls} ring-2 ring-current/30` : "border border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                      }`}
                    >
                      {on ? "✓ " : ""}
                      {label}
                    </button>
                  ))}
                </div>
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
