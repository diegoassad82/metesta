import { randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { sendEmail } from "@/lib/notify/email";
import { verificationReceived } from "@/lib/notify/templates";
import { blindIndex, encryptBytes, encryptText } from "@/lib/identity/crypto";
import { identityFileError, isValidCpf, onlyDigits } from "@/lib/identity/br-docs";
import { IDENTITY_BUCKET, createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

function fail(error: string, status = 400) {
  return NextResponse.json({ ok: false, error }, { status });
}

/** Status do envio do próprio usuário (sem dados sensíveis). */
export async function GET() {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return fail("Entre para continuar.", 401);
  const admin = createAdminClient();
  if (!admin) return fail("Verificação indisponível.", 503);
  const { data } = await admin
    .from("identity_private")
    .select("cpf_last2, phone_last4, submitted_at")
    .eq("profile_id", auth.user.id)
    .maybeSingle();
  return NextResponse.json({ ok: true, ...(data ?? {}) });
}

export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  const user = auth.user;
  if (!user) return fail("Entre para continuar.", 401);
  if (!user.email_confirmed_at) return fail("Confirme seu e-mail antes de enviar documentos.", 403);

  const admin = createAdminClient();
  if (!admin || !process.env.METESTA_ENCRYPTION_KEY) return fail("Verificação indisponível.", 503);

  const form = await request.formData().catch(() => null);
  if (!form) return fail("Envio inválido.");
  const cpf = onlyDigits(String(form.get("cpf") ?? ""));
  if (!isValidCpf(cpf)) return fail("CPF inválido.");
  if (form.get("consent") !== "on") return fail("Autorize o uso dos dados para verificação.");

  const files = {
    documento: form.get("documento") as File | null,
    selfie: form.get("selfie") as File | null,
  };
  const fileError =
    identityFileError(files.documento, "o documento com foto") ||
    identityFileError(files.selfie, "a selfie segurando o documento");
  if (fileError) return fail(fileError);

  const cpfHash = blindIndex("cpf", cpf);
  const { data: owner } = await admin
    .from("identity_private")
    .select("profile_id")
    .eq("cpf_hash", cpfHash)
    .maybeSingle();
  if (owner && owner.profile_id !== user.id) return fail("Este CPF já está vinculado a outra conta.");

  const { data: profile } = await admin
    .from("profiles")
    .select("verification_status")
    .eq("id", user.id)
    .maybeSingle();
  if (profile?.verification_status === "verificado") return fail("Sua identidade já foi verificada.");

  const rows: { profile_id: string; kind: string; storage_path: string; mime_type: string; size_bytes: number }[] = [];
  for (const [kind, file] of Object.entries(files) as [string, File][]) {
    const path = `${user.id}/${kind}-${randomUUID()}.bin`;
    const sealed = encryptBytes(Buffer.from(await file.arrayBuffer()));
    const { error } = await admin.storage
      .from(IDENTITY_BUCKET)
      .upload(path, sealed, { contentType: "application/octet-stream", upsert: false });
    if (error) {
      console.error("[verificacao] upload falhou", error.message);
      return fail("Não foi possível enviar os arquivos. Tente de novo.", 500);
    }
    rows.push({ profile_id: user.id, kind, storage_path: path, mime_type: file.type, size_bytes: file.size });
  }

  const now = new Date().toISOString();
  const { error: idError } = await admin.from("identity_private").upsert({
    profile_id: user.id,
    cpf_enc: encryptText(cpf),
    cpf_hash: cpfHash,
    cpf_last2: cpf.slice(-2),
    submitted_at: now,
    updated_at: now,
  });
  if (idError) {
    const dup = idError.code === "23505";
    return fail(dup ? "Este CPF já está vinculado a outra conta." : "Não foi possível salvar.", dup ? 400 : 500);
  }
  const { error: docError } = await admin.from("identity_documents").insert(rows);
  if (docError) return fail("Não foi possível salvar os documentos.", 500);

  const { data: updated } = await admin
    .from("profiles")
    .update({ verification_status: "pendente" })
    .eq("id", user.id)
    .select("full_name")
    .maybeSingle();
  if (user.email) await sendEmail({ to: user.email, ...verificationReceived(updated?.full_name) });
  return NextResponse.json({ ok: true, submitted_at: now });
}
