import { extractAreasLocal, matchInterestsLocal, type InterestMatchInput } from "@/lib/ai/local-intelligence";
import { sanitizePlainText } from "@/lib/text-normalize";

const AI_TIMEOUT_MS = 2500;

/** IA paga só com chave E flag explícita (evita proxy público sem opt-in). */
function aiEnabled(): boolean {
  const flagged =
    process.env.METESTA_AI_ENABLED === "1" || process.env.METESTA_AI_ENABLED === "true";
  return flagged && Boolean(process.env.OPENAI_API_KEY || process.env.METESTA_AI_API_KEY);
}

async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<T>((_, reject) => {
        timer = setTimeout(() => reject(new Error("timeout")), ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

/**
 * Chama provedor OpenAI-compatible se houver chave; senão/erro/timeout → local.
 * Nunca envia e-mail, telefone ou credenciais — só texto sanitizado de título/escopo.
 */
export async function suggestFromAi(text: string): Promise<{
  areas: string[];
  categories: string[];
  tags: string[];
  source: "ai" | "local";
}> {
  const cleaned = sanitizePlainText(text, 1500);
  const local = extractAreasLocal(cleaned);
  if (!aiEnabled() || !cleaned) return local;

  try {
    const key = process.env.OPENAI_API_KEY || process.env.METESTA_AI_API_KEY || "";
    const base = process.env.METESTA_AI_BASE_URL || "https://api.openai.com/v1";
    const res = await withTimeout(
      fetch(`${base}/chat/completions`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${key}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: process.env.METESTA_AI_MODEL || "gpt-4o-mini",
          temperature: 0.2,
          response_format: { type: "json_object" },
          messages: [
            {
              role: "system",
              content:
                'Extraia áreas, categorias e tags curtas em português do Brasil a partir do texto. Responda JSON {"areas":[],"categories":[],"tags":[]}. Sem dados pessoais.',
            },
            { role: "user", content: cleaned },
          ],
        }),
      }),
      AI_TIMEOUT_MS
    );
    if (!res.ok) return local;
    const data = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const content = data.choices?.[0]?.message?.content;
    if (!content) return local;
    const parsed = JSON.parse(content) as {
      areas?: unknown;
      categories?: unknown;
      tags?: unknown;
    };
    const asList = (v: unknown) =>
      Array.isArray(v) ? v.filter((x): x is string => typeof x === "string").slice(0, 8) : [];
    return {
      areas: asList(parsed.areas).length ? asList(parsed.areas) : local.areas,
      categories: asList(parsed.categories).length ? asList(parsed.categories) : local.categories,
      tags: asList(parsed.tags).length ? asList(parsed.tags) : local.tags,
      source: "ai",
    };
  } catch {
    return local;
  }
}

export async function matchFromAi(input: InterestMatchInput): Promise<ReturnType<typeof matchInterestsLocal>> {
  const local = matchInterestsLocal(input);
  if (!aiEnabled()) return local;

  try {
    const key = process.env.OPENAI_API_KEY || process.env.METESTA_AI_API_KEY || "";
    const base = process.env.METESTA_AI_BASE_URL || "https://api.openai.com/v1";
    const payload = {
      title: sanitizePlainText(input.title, 200),
      description: sanitizePlainText(input.description || "", 500),
      category: sanitizePlainText(input.category || "", 80),
      tags: (input.tags || []).slice(0, 8),
      interests: (input.interests || []).slice(0, 12),
    };
    const res = await withTimeout(
      fetch(`${base}/chat/completions`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${key}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          model: process.env.METESTA_AI_MODEL || "gpt-4o-mini",
          temperature: 0.2,
          response_format: { type: "json_object" },
          messages: [
            {
              role: "system",
              content:
                'Avalie compatibilidade entre uma demonstração e interesses. JSON {"score":0-100,"reasons":["..."],"shared":["..."]}. Motivos curtos em PT-BR no formato "Combina porque você trabalha com X e esta demonstração envolve X".',
            },
            { role: "user", content: JSON.stringify(payload) },
          ],
        }),
      }),
      AI_TIMEOUT_MS
    );
    if (!res.ok) return local;
    const data = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const content = data.choices?.[0]?.message?.content;
    if (!content) return local;
    const parsed = JSON.parse(content) as {
      score?: number;
      reasons?: string[];
      shared?: string[];
    };
    return {
      score: Math.max(0, Math.min(100, Number(parsed.score) || local.score)),
      reasons:
        Array.isArray(parsed.reasons) && parsed.reasons.length
          ? parsed.reasons.filter((r) => typeof r === "string").slice(0, 4)
          : local.reasons,
      shared:
        Array.isArray(parsed.shared) && parsed.shared.length
          ? parsed.shared.filter((r) => typeof r === "string").slice(0, 4)
          : local.shared,
      source: "ai",
    };
  } catch {
    return local;
  }
}
