import { NextResponse } from "next/server";
import { ALVO_ESTAGIOS, ALVO_TIPOS, CANAIS, ITEM_STATUS, ITEM_TIPOS } from "@/lib/marketing";
import { requireCommunityAdmin } from "@/lib/marketing/gate";

const NO_STORE = { "Cache-Control": "no-store" };

export async function GET() {
  const gate = await requireCommunityAdmin();
  if (!gate.ok) return gate.response;
  const { admin } = gate;
  const [itens, alvos, origem, lista, trocas] = await Promise.all([
    admin.from("marketing_itens").select("*").order("created_at", { ascending: false }).limit(300),
    admin.from("marketing_alvos").select("*").order("updated_at", { ascending: false }).limit(500),
    // Sem a coluna contato: o painel só mostra agregados.
    admin.from("lista_vip_origem").select("indicado_por, utm_source, email_etapa, descadastrado_em, created_at").limit(10000),
    admin.from("lista_espera").select("created_at").order("created_at", { ascending: false }).limit(10000),
    // "Sei fazer / Preciso de" (migration 017) para combinar as primeiras trocas.
    admin
      .from("lista_vip_origem")
      .select("nome, codigo, sei_fazer, preciso_de, created_at")
      .or("sei_fazer.not.is.null,preciso_de.not.is.null")
      .order("created_at", { ascending: false })
      .limit(1000),
  ]);
  const error = itens.error || alvos.error || origem.error;
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  return NextResponse.json(
    {
      ok: true,
      itens: itens.data ?? [],
      alvos: alvos.data ?? [],
      origem: origem.data ?? [],
      listaEspera: (lista.data ?? []).map((r) => r.created_at as string),
      necessidades: trocas.error ? [] : (trocas.data ?? []),
    },
    { headers: NO_STORE }
  );
}

type Body = { kind?: string; action?: string; id?: string; data?: Record<string, unknown> };

function str(v: unknown, max = 5000): string | null {
  if (v === null) return null;
  return typeof v === "string" ? v.slice(0, max) : null;
}

function pick(data: Record<string, unknown>, fields: Record<string, readonly string[] | number>) {
  const out: Record<string, unknown> = {};
  for (const [k, rule] of Object.entries(fields)) {
    if (!(k in data)) continue;
    const v = data[k];
    if (typeof rule === "number") out[k] = v === "" ? null : str(v, rule);
    else if (typeof v === "string" && rule.includes(v)) out[k] = v;
  }
  return out;
}

const ITEM_FIELDS = {
  agente: 40,
  tipo: ITEM_TIPOS,
  canal: CANAIS,
  titulo: 200,
  texto: 10000,
  arte_url: 1000,
  status: ITEM_STATUS,
  motivo: 1000,
  agendado_para: 40,
} as const;

const ALVO_FIELDS = {
  nome: 200,
  tipo: ALVO_TIPOS,
  pessoa: 200,
  cargo: 200,
  link: 1000,
  estagio: ALVO_ESTAGIOS,
  proximo_passo: 500,
  mensagem_sugerida: 5000,
  notas: 5000,
} as const;

export async function POST(req: Request) {
  const gate = await requireCommunityAdmin();
  if (!gate.ok) return gate.response;
  const { admin, userId } = gate;
  const body = (await req.json().catch(() => ({}))) as Body;
  const table = body.kind === "item" ? "marketing_itens" : body.kind === "alvo" ? "marketing_alvos" : null;
  if (!table) return NextResponse.json({ ok: false, error: "tipo inválido" }, { status: 400 });

  if (body.action === "delete" && body.id) {
    const { error } = await admin.from(table).delete().eq("id", body.id);
    return NextResponse.json({ ok: !error, error: error?.message }, { status: error ? 500 : 200 });
  }

  const patch = pick(body.data ?? {}, body.kind === "item" ? ITEM_FIELDS : ALVO_FIELDS);
  if (body.kind === "item" && typeof patch.status === "string") {
    if (patch.status === "aprovado") patch.aprovado_por = userId;
    if (patch.status === "publicado") patch.publicado_em = new Date().toISOString();
  }

  if (body.action === "create") {
    if (body.kind === "alvo" && !patch.nome) return NextResponse.json({ ok: false, error: "nome obrigatório" }, { status: 400 });
    const { data, error } = await admin.from(table).insert(patch).select("*").single();
    return NextResponse.json({ ok: !error, row: data, error: error?.message }, { status: error ? 500 : 200 });
  }
  if (body.action === "update" && body.id) {
    const { data, error } = await admin.from(table).update(patch).eq("id", body.id).select("*").single();
    return NextResponse.json({ ok: !error, row: data, error: error?.message }, { status: error ? 500 : 200 });
  }
  return NextResponse.json({ ok: false, error: "ação inválida" }, { status: 400 });
}
