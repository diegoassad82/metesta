import { NextResponse } from "next/server";
import { matchFromAi } from "@/lib/ai/provider";
import { checkRateLimit, clientKeyFromRequest } from "@/lib/ai/rate-limit";
import { sanitizePlainText } from "@/lib/text-normalize";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const rl = checkRateLimit(`ai-match:${clientKeyFromRequest(req)}`, 20, 60_000);
  if (!rl.ok) {
    return NextResponse.json(
      {
        error: "Muitas solicitações.",
        score: 0,
        reasons: [],
        shared: [],
        source: "local",
      },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  try {
    const body = (await req.json()) as {
      title?: unknown;
      description?: unknown;
      category?: unknown;
      tags?: unknown;
      interests?: unknown;
      profileBio?: unknown;
    };

    const asStrings = (v: unknown) =>
      Array.isArray(v)
        ? v
            .filter((x): x is string => typeof x === "string")
            .map((x) => sanitizePlainText(x, 80))
            .filter(Boolean)
            .slice(0, 12)
        : [];

    const result = await matchFromAi({
      title: sanitizePlainText(String(body.title || ""), 200),
      description: sanitizePlainText(String(body.description || ""), 500),
      category: sanitizePlainText(String(body.category || ""), 80),
      tags: asStrings(body.tags),
      interests: asStrings(body.interests),
      profileBio: sanitizePlainText(String(body.profileBio || ""), 400),
    });
    return NextResponse.json(result);
  } catch {
    return NextResponse.json(
      { score: 0, reasons: ["Não foi possível calcular o match."], shared: [], source: "local" },
      { status: 400 }
    );
  }
}
