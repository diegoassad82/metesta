import { NextResponse } from "next/server";
import { checkRateLimit, clientKeyFromRequest } from "@/lib/ai/rate-limit";
import { suggestFromAi } from "@/lib/ai/provider";
import { sanitizePlainText } from "@/lib/text-normalize";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const rl = checkRateLimit(`ai-suggest:${clientKeyFromRequest(req)}`, 20, 60_000);
  if (!rl.ok) {
    return NextResponse.json(
      { error: "Muitas solicitações.", areas: [], categories: [], tags: [], source: "local" },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  let text = "";
  try {
    const body = (await req.json()) as { text?: unknown };
    text = sanitizePlainText(String(body.text || ""), 1500);
  } catch {
    return NextResponse.json(
      { error: "JSON inválido", areas: [], categories: [], tags: [], source: "local" },
      { status: 400 }
    );
  }

  const result = await suggestFromAi(text);
  return NextResponse.json(result);
}
