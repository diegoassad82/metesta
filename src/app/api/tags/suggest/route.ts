import { NextResponse } from "next/server";
import { checkRateLimit, clientKeyFromRequest } from "@/lib/ai/rate-limit";
import { suggestFromAi } from "@/lib/ai/provider";
import { moderateTag, resolveCanonicalLabel, suggestTags } from "@/lib/tags/catalog";
import { sanitizePlainText } from "@/lib/text-normalize";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const rl = checkRateLimit(`tags:${clientKeyFromRequest(req)}`, 40, 60_000);
  if (!rl.ok) {
    return NextResponse.json(
      { error: "Muitas solicitações. Tente em instantes.", items: [] },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  let body: { query?: unknown; corpus?: unknown } = {};
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "JSON inválido", items: [] }, { status: 400 });
  }

  const query = sanitizePlainText(String(body.query || ""), 80);
  const corpus = Array.isArray(body.corpus)
    ? body.corpus
        .filter((c): c is string => typeof c === "string")
        .map((c) => sanitizePlainText(c, 200))
        .slice(0, 12)
    : [];

  const local = suggestTags({ query, corpus, limit: 8 });

  // Só chama IA paga com query real (evita billing em foco/corpus vazio)
  let source: "ai" | "local" = "local";
  let items = local;
  if (query.length >= 2) {
    const ai = await suggestFromAi([query, ...corpus.slice(0, 3)].join(" "));
    if (ai.source === "ai" && ai.tags.length) {
      source = "ai";
      const merged = [...ai.tags, ...local.map((l) => l.label)];
      const seen = new Set<string>();
      items = [];
      for (const raw of merged) {
        const label = resolveCanonicalLabel(raw, []);
        const mod = moderateTag(label);
        if (!mod.ok || seen.has(mod.slug)) continue;
        seen.add(mod.slug);
        items.push({ label: mod.label, score: 40 - items.length, moderated: mod.moderated });
        if (items.length >= 8) break;
      }
    }
  }

  return NextResponse.json({ items, source });
}
