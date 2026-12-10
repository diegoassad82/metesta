"use client";

import {
  extractAreasLocal,
  matchInterestsLocal,
  type InterestMatchInput,
  type InterestMatchResult,
  type AreaExtractResult,
} from "@/lib/ai/local-intelligence";
import { suggestTags } from "@/lib/tags/catalog";

async function postJson<T>(url: string, body: unknown, signal?: AbortSignal): Promise<T | null> {
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal,
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

/** Sugestões de tags: API com timeout → fallback local. Nunca bloqueia a UI. */
export async function fetchTagSuggestions(opts: {
  query: string;
  corpus?: string[];
  signal?: AbortSignal;
}): Promise<{ label: string; score: number; moderated: boolean; source: "ai" | "local" }[]> {
  const local = suggestTags({ query: opts.query, corpus: opts.corpus, limit: 8 }).map((s) => ({
    ...s,
    source: "local" as const,
  }));

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 2200);
  const onAbort = () => controller.abort();
  opts.signal?.addEventListener("abort", onAbort);

  try {
    const remote = await postJson<{
      items?: { label: string; score?: number; moderated?: boolean }[];
      source?: "ai" | "local";
    }>("/api/tags/suggest", { query: opts.query, corpus: opts.corpus || [] }, controller.signal);
    if (!remote?.items?.length) return local;
    return remote.items.map((i) => ({
      label: i.label,
      score: i.score ?? 1,
      moderated: i.moderated ?? true,
      source: remote.source || "local",
    }));
  } catch {
    return local;
  } finally {
    clearTimeout(timer);
    opts.signal?.removeEventListener("abort", onAbort);
  }
}

export async function fetchAreaExtraction(
  text: string,
  signal?: AbortSignal
): Promise<AreaExtractResult> {
  const local = extractAreasLocal(text);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 2200);
  const onAbort = () => controller.abort();
  signal?.addEventListener("abort", onAbort);
  try {
    const remote = await postJson<AreaExtractResult>(
      "/api/ai/suggest",
      { text },
      controller.signal
    );
    return remote || local;
  } catch {
    return local;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", onAbort);
  }
}

export async function fetchInterestMatch(
  input: InterestMatchInput,
  signal?: AbortSignal
): Promise<InterestMatchResult> {
  const local = matchInterestsLocal(input);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 2200);
  const onAbort = () => controller.abort();
  signal?.addEventListener("abort", onAbort);
  try {
    const remote = await postJson<InterestMatchResult>(
      "/api/ai/match",
      input,
      controller.signal
    );
    return remote || local;
  } catch {
    return local;
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", onAbort);
  }
}
