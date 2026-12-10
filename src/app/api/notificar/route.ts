import { NextResponse, type NextRequest } from "next/server";
import { sendEmail } from "@/lib/notify/email";
import { emailOf, namesOf } from "@/lib/notify/recipients";
import { connectionEmail, connectionEventFromRow, verificationDecided } from "@/lib/notify/templates";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

const FRESH_MS = 5 * 60 * 1000;

function reply(body: Record<string, unknown>, status = 200) {
  return NextResponse.json(body, { status });
}

/**
 * Dispara e-mail depois de uma ação já gravada no banco. O conteúdo vem do estado atual
 * da linha (não do cliente) e só quem participou da ação pode disparar.
 */
export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return reply({ ok: false, error: "Entre para continuar." }, 401);
  const admin = createAdminClient();
  if (!admin) return reply({ ok: true, sent: 0 });

  const body = (await request.json().catch(() => null)) as
    | { kind: "connection"; connectionId: string }
    | { kind: "verification"; profileId: string }
    | null;
  if (!body) return reply({ ok: false, error: "Pedido inválido." }, 400);

  if (body.kind === "verification") {
    const { data: isAdmin } = await supabase.rpc("is_community_admin");
    if (isAdmin !== true) return reply({ ok: false, error: "Acesso restrito." }, 403);
    const { data: p } = await admin
      .from("profiles")
      .select("full_name, verification_status, verification_reason, verification_updated_at")
      .eq("id", body.profileId)
      .maybeSingle();
    if (!p || !["verificado", "rejeitado"].includes(p.verification_status)) return reply({ ok: true, sent: 0 });
    if (!p.verification_updated_at || Date.now() - Date.parse(p.verification_updated_at) > FRESH_MS) {
      return reply({ ok: true, sent: 0 });
    }
    const to = await emailOf(admin, body.profileId);
    if (!to) return reply({ ok: true, sent: 0 });
    await sendEmail({ to, ...verificationDecided(p.full_name, p.verification_status, p.verification_reason) });
    return reply({ ok: true, sent: 1 });
  }

  if (body.kind === "connection") {
    const { data: c } = await admin
      .from("connections")
      .select(
        "id, status, requester_id, owner_id, updated_at, requester_confirmed_at, owner_confirmed_at, disputed_at, disputed_by, dispute_resolved_at, dispute_resolution, post:posts(title)"
      )
      .eq("id", body.connectionId)
      .maybeSingle();
    if (!c) return reply({ ok: true, sent: 0 });
    if (Date.now() - Date.parse(c.updated_at) > FRESH_MS) return reply({ ok: true, sent: 0 });

    const event = connectionEventFromRow(c);
    if (!event) return reply({ ok: true, sent: 0 });

    const parties = [c.requester_id, c.owner_id] as string[];
    const callerIsParty = parties.includes(auth.user.id);
    let recipients: string[];
    if (event === "contestacao_resolvida") {
      const { data: isAdmin } = await supabase.rpc("is_community_admin");
      if (isAdmin !== true) return reply({ ok: false, error: "Acesso restrito." }, 403);
      recipients = parties;
    } else {
      if (!callerIsParty) return reply({ ok: false, error: "Acesso restrito." }, 403);
      recipients = parties.filter((id) => id !== auth.user!.id);
    }

    const names = await namesOf(admin, parties);
    const post = (Array.isArray(c.post) ? c.post[0] : c.post) as { title?: string } | null;
    let sent = 0;
    for (const id of recipients) {
      const to = await emailOf(admin, id);
      if (!to) continue;
      const otherId = parties.find((p) => p !== id) as string;
      const tpl = connectionEmail(event, {
        name: names.get(id),
        otherName: names.get(otherId),
        title: post?.title || "Troca no Me Testa",
        outcome: c.dispute_resolution,
      });
      if ((await sendEmail({ to, ...tpl })).ok) sent += 1;
    }
    return reply({ ok: true, sent });
  }

  return reply({ ok: false, error: "Pedido inválido." }, 400);
}
