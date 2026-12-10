import { NextResponse, type NextRequest } from "next/server";
import { sendEmail } from "@/lib/notify/email";
import { emailOf, namesOf } from "@/lib/notify/recipients";
import {
  VERIFICATION_SLA_HOURS,
  connectionEmail,
  postExpiringEmail,
  verificationOverdueEmail,
} from "@/lib/notify/templates";
import { createAdminClient } from "@/lib/supabase/admin";

const DAY = 24 * 60 * 60 * 1000;

/** Cron diário da Vercel (vercel.json). Protegido por CRON_SECRET. */
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  const admin = createAdminClient();
  if (!admin) return NextResponse.json({ ok: false, error: "Supabase indisponível" }, { status: 503 });

  const started = new Date();
  const { data: maintenance, error } = await admin.rpc("run_daily_maintenance");
  if (error) {
    console.error("[cron] run_daily_maintenance", error.message);
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }

  let emails = 0;
  const now = Date.now();

  // Anúncios que saem da vitrine em 2–3 dias (janela de 24h = um aviso por anúncio).
  const { data: expiring } = await admin
    .from("posts")
    .select("id, title, author_id, expires_at")
    .eq("is_active", true)
    .gte("expires_at", new Date(now + 2 * DAY).toISOString())
    .lt("expires_at", new Date(now + 3 * DAY).toISOString());
  const authorNames = await namesOf(admin, [...new Set((expiring ?? []).map((p) => p.author_id))]);
  for (const p of expiring ?? []) {
    const to = await emailOf(admin, p.author_id);
    if (to && (await sendEmail({ to, ...postExpiringEmail(authorNames.get(p.author_id), p.title, p.expires_at) })).ok) emails += 1;
  }

  // Trocas liberadas automaticamente agora.
  const { data: released } = await admin
    .from("connections")
    .select("id, requester_id, owner_id, post:posts(title)")
    .gte("auto_released_at", started.toISOString());
  for (const c of released ?? []) {
    const names = await namesOf(admin, [c.requester_id, c.owner_id]);
    const post = (Array.isArray(c.post) ? c.post[0] : c.post) as { title?: string } | null;
    for (const id of [c.requester_id, c.owner_id]) {
      const to = await emailOf(admin, id);
      const other = id === c.requester_id ? c.owner_id : c.requester_id;
      if (!to) continue;
      const tpl = connectionEmail("concluida", { name: names.get(id), otherName: names.get(other), title: post?.title || "Troca" });
      if ((await sendEmail({ to, ...tpl })).ok) emails += 1;
    }
  }

  // Fila de verificação atrasada → avisa a moderação.
  const { data: overdue } = await admin
    .from("identity_private")
    .select("profile_id, submitted_at, profiles!inner(verification_status)")
    .eq("profiles.verification_status", "pendente")
    .lt("submitted_at", new Date(now - VERIFICATION_SLA_HOURS * 60 * 60 * 1000).toISOString());
  if (overdue?.length) {
    const { data: mods } = await admin.from("profiles").select("id").eq("account_role", "admin").is("suspended_at", null);
    for (const m of mods ?? []) {
      const to = await emailOf(admin, m.id);
      if (to && (await sendEmail({ to, ...verificationOverdueEmail(overdue.length) })).ok) emails += 1;
    }
  }

  return NextResponse.json({ ok: true, ...(maintenance as object), emails });
}
