/** Normalização de texto para tags, áreas e matching (sem acentos, caixa unificada). */

const STOPWORDS = new Set([
  "a",
  "o",
  "os",
  "as",
  "um",
  "uma",
  "uns",
  "umas",
  "de",
  "da",
  "do",
  "das",
  "dos",
  "e",
  "em",
  "no",
  "na",
  "nos",
  "nas",
  "para",
  "por",
  "com",
  "sem",
  "que",
  "se",
  "ao",
  "à",
  "ou",
  "meu",
  "minha",
  "seu",
  "sua",
  "the",
  "and",
  "for",
  "of",
]);

export function stripDiacritics(value: string): string {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

export function normalizeKey(value: string): string {
  return stripDiacritics(value)
    .toLowerCase()
    .trim()
    .replace(/[_/]+/g, " ")
    .replace(/[^\w+#\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function slugify(value: string): string {
  return normalizeKey(value).replace(/\s+/g, "-").replace(/-+/g, "-");
}

/** Singularização leve em PT para evitar duplicatas óbvias (planilhas→planilha). */
export function singularizeToken(token: string): string {
  const t = token.toLowerCase();
  if (t.length <= 3) return t;
  if (t.endsWith("oes")) return `${t.slice(0, -3)}ao`;
  if (t.endsWith("aes")) return `${t.slice(0, -3)}ao`;
  if (t.endsWith("ais")) return `${t.slice(0, -3)}al`;
  if (t.endsWith("ns")) return `${t.slice(0, -1)}m`;
  if (t.endsWith("s") && !t.endsWith("ss")) return t.slice(0, -1);
  return t;
}

export function tokenize(text: string): string[] {
  return normalizeKey(text)
    .split(/[^a-z0-9+#]+/)
    .map(singularizeToken)
    .filter((t) => t.length > 2 && !STOPWORDS.has(t));
}

export function jaccard(a: Set<string>, b: Set<string>): number {
  if (!a.size || !b.size) return 0;
  let hit = 0;
  for (const t of a) if (b.has(t)) hit += 1;
  return hit / (a.size + b.size - hit);
}

export function sanitizePlainText(value: string, maxLen = 2000): string {
  return value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLen);
}
