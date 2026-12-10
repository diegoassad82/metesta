import { NextResponse } from "next/server";
import { sendEmail } from "@/lib/notify/email";
import { vipEmail } from "@/lib/marketing/emails";
import { isEmail, makeReferralCode, normalizeContato, parseOrigem, proximoEnvio } from "@/lib/marketing";
import { createAdminClient } from "@/lib/supabase/admin";

const WINDOW_MS = 15 * 60 * 1000;

/**
 * Chamado pela landing logo após a inscrição na lista_espera (que não é alterada).
 * Registra origem/indicação, devolve o código de convite e envia o e-mail de boas-vindas.
 */
export async function POST(req: Request) {
  const admin = createAdminClient();
  if (!admin) return NextResponse.json({ ok: false, error: "indisponível" }, { status: 503 });

  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const raw = typeof body?.contato === "string" ? body.contato.trim() : "";
  const nome = typeof body?.nome === "string" ? body.nome.trim().slice(0, 120) : null;
  const texto = (k: string) => (typeof body?.[k] === "string" ? (body[k] as string).trim().slice(0, 300) || null : null);
  const necessidades = { sei_fazer: texto("sei_fazer"), preciso_de: texto("preciso_de") };
  if (!raw || raw.length > 200) return NextResponse.json({ ok: false, error: "contato inválido" }, { status: 400 });

  // Só aceita quem acabou de entrar na lista_espera (evita uso para disparar e-mails a terceiros).
  const { data: recent } = await admin
    .from("lista_espera")
    .select("id")
    .eq("contato", raw)
    .gte("created_at", new Date(Date.now() - WINDOW_MS).toISOString())
    .limit(1);
  if (!recent?.length) return NextResponse.json({ ok: false, error: "inscrição não encontrada" }, { status: 404 });

  const contato = normalizeContato(raw);
  const { data: existing } = await admin.from("lista_vip_origem").select("codigo").eq("contato", contato).maybeSingle();
  if (existing) {
    await salvarNecessidades(admin, existing.codigo, necessidades);
    return NextResponse.json({ ok: true, codigo: existing.codigo });
  }

  const params = new URLSearchParams();
  for (const k of ["utm_source", "utm_medium", "utm_campaign", "ref"]) {
    if (typeof body?.[k] === "string") params.set(k, body[k] as string);
  }
  const origem = parseOrigem(params);
  let indicado_por: string | null = null;
  if (origem.ref) {
    const { data: ref } = await admin.from("lista_vip_origem").select("codigo").eq("codigo", origem.ref).maybeSingle();
    indicado_por = ref?.codigo ?? null;
  }

  let codigo = "";
  for (let i = 0; i < 3 && !codigo; i += 1) {
    const candidate = makeReferralCode();
    const { error } = await admin.from("lista_vip_origem").insert({
      contato,
      nome,
      codigo: candidate,
      indicado_por,
      utm_source: origem.utm_source,
      utm_medium: origem.utm_medium,
      utm_campaign: origem.utm_campaign,
    });
    if (!error) codigo = candidate;
    else if (error.code !== "23505") {
      console.error("[lista-vip] origem", error.message);
      return NextResponse.json({ ok: false, error: "falha ao registrar" }, { status: 500 });
    }
  }
  if (!codigo) return NextResponse.json({ ok: false, error: "falha ao registrar" }, { status: 500 });
  await salvarNecessidades(admin, codigo, necessidades);

  if (isEmail(contato) && (await sendEmail({ to: contato, ...vipEmail(0, { nome, codigo }) })).ok) {
    const next = proximoEnvio(0, new Date());
    await admin
      .from("lista_vip_origem")
      .update({ email_etapa: next.etapa, email_proximo_em: next.proximo })
      .eq("codigo", codigo);
  }
  return NextResponse.json({ ok: true, codigo });
}

/** "Sei fazer / Preciso de" (migration 017). Falha não bloqueia a inscrição. */
async function salvarNecessidades(
  admin: NonNullable<ReturnType<typeof createAdminClient>>,
  codigo: string,
  dados: { sei_fazer: string | null; preciso_de: string | null }
) {
  if (!dados.sei_fazer && !dados.preciso_de) return;
  const { error } = await admin.from("lista_vip_origem").update(dados).eq("codigo", codigo);
  if (error) console.error("[lista-vip] necessidades", error.message);
}
