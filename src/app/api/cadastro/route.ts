import { NextResponse, type NextRequest } from "next/server";
import { blindIndex, encryptText } from "@/lib/identity/crypto";
import { normalizeBrMobile } from "@/lib/identity/br-docs";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

function fail(error: string, status = 400) {
  return NextResponse.json({ ok: false, error }, { status });
}

export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const email = String(body?.email ?? "").trim();
  const password = String(body?.password ?? "");
  const fullName = String(body?.fullName ?? "").trim();
  const phone = normalizeBrMobile(String(body?.phone ?? ""));

  if (fullName.length < 3) return fail("Informe seu nome completo.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail("Informe um e-mail válido.");
  if (password.length < 6) return fail("A senha precisa ter pelo menos 6 caracteres.");
  if (!phone) return fail("Informe um celular válido com DDD.");

  const admin = createAdminClient();
  if (!admin || !process.env.METESTA_ENCRYPTION_KEY) {
    return fail("Cadastro indisponível no momento. Tente mais tarde.", 503);
  }

  const phoneHash = blindIndex("phone", phone);
  const { data: taken } = await admin
    .from("identity_private")
    .select("profile_id")
    .eq("phone_hash", phoneHash)
    .maybeSingle();
  if (taken) return fail("Este celular já está em uma conta. Use Entrar.");

  const supabase = await createClient();
  const origin = new URL(request.url).origin;
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: fullName },
      emailRedirectTo: `${origin}/auth/callback?next=/conta`,
    },
  });
  if (error) return NextResponse.json({ ok: false, error: error.message }, { status: 400 });

  const user = data.user;
  // Com confirmação de e-mail ligada, e-mail já cadastrado volta sem identities.
  if (!user || (user.identities && user.identities.length === 0)) {
    return fail("Este e-mail já tem conta. Use Entrar.");
  }

  const { error: insertError } = await admin.from("identity_private").upsert({
    profile_id: user.id,
    phone_enc: encryptText(phone),
    phone_hash: phoneHash,
    phone_last4: phone.slice(-4),
    updated_at: new Date().toISOString(),
  });
  if (insertError) {
    console.error("[cadastro] falha ao gravar telefone", insertError.code);
  }

  return NextResponse.json({ ok: true, needsConfirmation: !data.session });
}
