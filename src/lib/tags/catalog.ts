import { SUGGESTED_TAGS } from "@/lib/constants";
import {
  normalizeKey,
  sanitizePlainText,
  singularizeToken,
  slugify,
  tokenize,
} from "@/lib/text-normalize";

export const TAG_CATALOG_STORAGE_KEY = "metesta-tag-catalog-v1";
export const MAX_TAGS_PER_POST = 8;
export const MIN_TAG_LEN = 2;
export const MAX_TAG_LEN = 40;

/** Sinônimos básicos → label canônico (semente). */
const SYNONYM_MAP: Record<string, string> = {
  ia: "Validação de IA",
  "inteligencia artificial": "Validação de IA",
  "inteligência artificial": "Validação de IA",
  agente: "Agentes de IA",
  agentes: "Agentes de IA",
  "fluxo de ia": "Agentes de IA",
  ideias: "Validação de Ideias",
  ideia: "Validação de Ideias",
  mvp: "Teste de MVP",
  prototipo: "Teste de MVP",
  protótipo: "Teste de MVP",
  design: "Design",
  ui: "Design",
  ux: "Design",
  planilha: "Planilhas",
  planilhas: "Planilhas",
  excel: "Planilhas",
  vendas: "Vendas",
  atendimento: "Atendimento",
  whatsapp: "Atendimento",
  copy: "Copy",
  copywriting: "Copy",
  mentoria: "Mentoria",
  carreira: "Mentoria",
  curriculo: "Currículo",
  currículo: "Currículo",
  portfolio: "Portfólio",
  portfólio: "Portfólio",
  feedback: "Feedback",
};

const BLOCKED = [
  /porn/i,
  /xxx/i,
  /drogas?/i,
  /hack(ear|eio)?/i,
  /golpe/i,
  /casino/i,
];

export type TagRecord = {
  label: string;
  slug: string;
  usage: number;
  moderated: boolean;
  aliases: string[];
};

export type TagModeration =
  | { ok: true; label: string; slug: string; moderated: boolean }
  | { ok: false; error: string };

function seedCatalog(): TagRecord[] {
  return SUGGESTED_TAGS.map((label) => ({
    label,
    slug: slugify(label),
    usage: 1,
    moderated: true,
    aliases: [],
  }));
}

export function loadTagCatalog(): TagRecord[] {
  if (typeof window === "undefined") return seedCatalog();
  try {
    const raw = localStorage.getItem(TAG_CATALOG_STORAGE_KEY);
    if (!raw) {
      const seed = seedCatalog();
      localStorage.setItem(TAG_CATALOG_STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    const parsed = JSON.parse(raw) as TagRecord[];
    if (!Array.isArray(parsed) || !parsed.length) return seedCatalog();
    return mergeCatalog(seedCatalog(), parsed);
  } catch {
    return seedCatalog();
  }
}

export function saveTagCatalog(catalog: TagRecord[]): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(TAG_CATALOG_STORAGE_KEY, JSON.stringify(catalog));
}

function mergeCatalog(base: TagRecord[], extra: TagRecord[]): TagRecord[] {
  const bySlug = new Map<string, TagRecord>();
  for (const item of [...base, ...extra]) {
    const prev = bySlug.get(item.slug);
    if (!prev) {
      bySlug.set(item.slug, { ...item });
      continue;
    }
    bySlug.set(item.slug, {
      ...prev,
      usage: Math.max(prev.usage, item.usage) + (item.usage > 0 ? 0 : 0),
      moderated: prev.moderated || item.moderated,
      aliases: Array.from(new Set([...prev.aliases, ...item.aliases])),
      label: prev.usage >= item.usage ? prev.label : item.label,
    });
  }
  return [...bySlug.values()].sort((a, b) => b.usage - a.usage || a.label.localeCompare(b.label));
}

export function resolveCanonicalLabel(raw: string, catalog: TagRecord[]): string {
  const cleaned = sanitizePlainText(raw, MAX_TAG_LEN);
  const key = normalizeKey(cleaned);
  if (!key) return "";
  if (SYNONYM_MAP[key]) return SYNONYM_MAP[key];
  const singular = singularizeToken(key);
  if (SYNONYM_MAP[singular]) return SYNONYM_MAP[singular];
  for (const rec of catalog) {
    if (rec.slug === slugify(cleaned)) return rec.label;
    if (normalizeKey(rec.label) === key) return rec.label;
    if (rec.aliases.some((a) => normalizeKey(a) === key)) return rec.label;
  }
  // Title Case leve
  return cleaned
    .split(" ")
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

export function moderateTag(raw: string): TagModeration {
  const cleaned = sanitizePlainText(raw, MAX_TAG_LEN);
  if (cleaned.length < MIN_TAG_LEN) {
    return { ok: false, error: "Tag muito curta." };
  }
  if (cleaned.length > MAX_TAG_LEN) {
    return { ok: false, error: "Tag muito longa." };
  }
  if (BLOCKED.some((re) => re.test(cleaned))) {
    return { ok: false, error: "Tag não permitida." };
  }
  const tokens = tokenize(cleaned);
  if (!tokens.length) {
    return { ok: false, error: "Tag sem conteúdo útil." };
  }
  const slug = slugify(cleaned);
  const moderated = tokens.length >= 1 && cleaned.length >= 3;
  return { ok: true, label: cleaned, slug, moderated };
}

export function upsertTagUsage(label: string, delta = 1): TagRecord[] {
  const catalog = loadTagCatalog();
  const canonical = resolveCanonicalLabel(label, catalog);
  const mod = moderateTag(canonical);
  if (!mod.ok) return catalog;
  const idx = catalog.findIndex((t) => t.slug === mod.slug);
  if (idx >= 0) {
    catalog[idx] = {
      ...catalog[idx],
      usage: catalog[idx].usage + delta,
      moderated: catalog[idx].moderated || mod.moderated,
    };
  } else {
    catalog.push({
      label: mod.label,
      slug: mod.slug,
      usage: Math.max(1, delta),
      moderated: mod.moderated,
      aliases: [],
    });
  }
  const next = catalog.sort((a, b) => b.usage - a.usage);
  saveTagCatalog(next);
  return next;
}

export function learnTagsFromText(text: string): string[] {
  const catalog = loadTagCatalog();
  const tokens = tokenize(text);
  const learned: string[] = [];
  for (const token of tokens) {
    const label = resolveCanonicalLabel(token, catalog);
    const mod = moderateTag(label);
    if (!mod.ok) continue;
    if (label.length < 3) continue;
    // Só promove tokens que já existem no catálogo ou sinônimos — evita spam de unigramas
    const known =
      catalog.some((c) => c.slug === mod.slug) || Boolean(SYNONYM_MAP[normalizeKey(token)]);
    if (!known) continue;
    upsertTagUsage(label, 1);
    learned.push(label);
  }
  return Array.from(new Set(learned));
}

export function suggestTags(opts: {
  query?: string;
  corpus?: string[];
  limit?: number;
}): { label: string; score: number; moderated: boolean }[] {
  const limit = opts.limit ?? 8;
  const catalog = loadTagCatalog();
  const q = normalizeKey(opts.query || "");
  const corpusTokens = new Set((opts.corpus || []).flatMap((c) => tokenize(c)));

  const scored = catalog.map((rec) => {
    let score = rec.usage;
    const key = normalizeKey(rec.label);
    if (q) {
      if (key.startsWith(q) || rec.slug.startsWith(slugify(q))) score += 50;
      else if (key.includes(q)) score += 25;
      else score -= 10;
    }
    for (const t of tokenize(rec.label)) {
      if (corpusTokens.has(t)) score += 8;
    }
    if (!rec.moderated) score -= 15;
    return { label: rec.label, score, moderated: rec.moderated };
  });

  if (q && !scored.some((s) => normalizeKey(s.label) === q)) {
    const mod = moderateTag(opts.query || "");
    if (mod.ok) {
      scored.push({ label: mod.label, score: 5, moderated: mod.moderated });
    }
  }

  return scored
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score || a.label.localeCompare(b.label))
    .slice(0, limit);
}

export function normalizeTagList(tags: string[]): string[] {
  const catalog = loadTagCatalog();
  const out: string[] = [];
  const seen = new Set<string>();
  for (const raw of tags) {
    const canonical = resolveCanonicalLabel(raw, catalog);
    const mod = moderateTag(canonical);
    if (!mod.ok) continue;
    if (seen.has(mod.slug)) continue;
    seen.add(mod.slug);
    out.push(mod.label);
    if (out.length >= MAX_TAGS_PER_POST) break;
  }
  return out;
}
