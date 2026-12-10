/** Regras puras do marketing: origem/UTM, indicação e agenda da sequência da Lista VIP. */

export const LAUNCH_AT = "2027-01-01T11:00:00.000Z";
const DAY = 24 * 60 * 60 * 1000;

export const ITEM_STATUS = ["rascunho", "aprovado", "agendado", "publicado", "rejeitado"] as const;
export const ITEM_TIPOS = ["post", "roteiro", "email", "mensagem", "comentario"] as const;
export const CANAIS = ["linkedin", "instagram", "tiktok", "email", "whatsapp", "outro"] as const;
export const ALVO_TIPOS = ["empresa", "rh", "coworking", "faculdade", "comunidade", "criador", "outro"] as const;
export const ALVO_ESTAGIOS = ["mapeado", "aquecendo", "contatado", "conversa", "parceira", "descartado"] as const;

export type ItemStatus = (typeof ITEM_STATUS)[number];
export type Canal = (typeof CANAIS)[number];
export type AlvoEstagio = (typeof ALVO_ESTAGIOS)[number];

export const CANAL_LABEL: Record<Canal, string> = {
  linkedin: "LinkedIn",
  instagram: "Instagram",
  tiktok: "TikTok",
  email: "E-mail",
  whatsapp: "WhatsApp",
  outro: "Outro",
};

export const ESTAGIO_LABEL: Record<AlvoEstagio, string> = {
  mapeado: "Mapeado",
  aquecendo: "Aquecendo",
  contatado: "Contatado",
  conversa: "Conversa",
  parceira: "Parceira",
  descartado: "Descartado",
};

export type MarketingItem = {
  id: string;
  agente: string;
  tipo: string;
  canal: Canal;
  titulo: string;
  texto: string;
  arte_url: string | null;
  status: ItemStatus;
  motivo: string | null;
  agendado_para: string | null;
  publicado_em: string | null;
  created_at: string;
};

export type MarketingAlvo = {
  id: string;
  nome: string;
  tipo: string;
  pessoa: string | null;
  cargo: string | null;
  link: string | null;
  estagio: AlvoEstagio;
  proximo_passo: string | null;
  mensagem_sugerida: string | null;
  notas: string | null;
  updated_at: string;
};

export type Origem = {
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  ref: string | null;
};

const SLUG = /[^a-z0-9_-]/g;

function clean(v: string | null | undefined, max = 64): string | null {
  const s = (v ?? "").toLowerCase().trim().replace(SLUG, "").slice(0, max);
  return s || null;
}

/** Lê UTMs e ?ref= da URL da landing, só com caracteres seguros. */
export function parseOrigem(params: URLSearchParams): Origem {
  return {
    utm_source: clean(params.get("utm_source")),
    utm_medium: clean(params.get("utm_medium")),
    utm_campaign: clean(params.get("utm_campaign")),
    ref: clean(params.get("ref"), 16),
  };
}

export function isEmail(contato: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contato.trim());
}

/** E-mail em minúsculas; telefone só com dígitos. Evita duplicar a mesma pessoa. */
export function normalizeContato(contato: string): string {
  const s = contato.trim();
  if (isEmail(s)) return s.toLowerCase();
  const digits = s.replace(/\D/g, "");
  return digits || s.toLowerCase();
}

const ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";

export function makeReferralCode(random: () => number = Math.random): string {
  let out = "";
  for (let i = 0; i < 8; i += 1) out += ALPHABET.charAt(Math.floor(random() * ALPHABET.length));
  return out;
}

/**
 * Sequência da Lista VIP. `etapa` = próximo e-mail a enviar:
 * 0 boas-vindas (na inscrição) → 1 como funciona (+3 dias) → 2 convide amigos (+4 dias)
 * → 3 lançamento (em 01/01/2027) → 4 fim.
 */
export const ULTIMA_ETAPA = 3;

export function proximoEnvio(etapaEnviada: number, now: Date): { etapa: number; proximo: string | null } {
  const etapa = etapaEnviada + 1;
  if (etapa > ULTIMA_ETAPA) return { etapa, proximo: null };
  if (etapa === ULTIMA_ETAPA) {
    const launch = Date.parse(LAUNCH_AT);
    return { etapa, proximo: new Date(Math.max(launch, now.getTime() + DAY)).toISOString() };
  }
  const dias = etapa === 1 ? 3 : 4;
  return { etapa, proximo: new Date(now.getTime() + dias * DAY).toISOString() };
}

/** Conta inscritos por origem: ref → "indicacao", senão utm_source, senão "direto". */
export function origemLabel(row: { indicado_por: string | null; utm_source: string | null }): string {
  if (row.indicado_por) return "indicacao";
  return row.utm_source || "direto";
}

export function countBy<T>(rows: T[], key: (r: T) => string): Array<{ key: string; total: number }> {
  const map = new Map<string, number>();
  for (const r of rows) map.set(key(r), (map.get(key(r)) ?? 0) + 1);
  return [...map.entries()].map(([k, total]) => ({ key: k, total })).sort((a, b) => b.total - a.total);
}
