import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { TERMS_VERSION } from "@/lib/terms";

function fail(error: string, status = 400) {
  return NextResponse.json({ ok: false, error }, { status });
}

/** Registra o aceite dos termos com trilha de auditoria (só o servidor grava). */
export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  const user = auth.user;
  if (!user) return fail("Entre para continuar.", 401);

  const admin = createAdminClient();
  if (!admin) return fail("Registro de termos indisponível.", 503);

  const body = (await request.json().catch(() => ({}))) as { version?: unknown };
  if (body.version !== TERMS_VERSION) return fail("Versão dos termos desatualizada. Recarregue a página.", 409);

  const forwarded = request.headers.get("x-forwarded-for") || "";
  const ip = forwarded.split(",")[0]?.trim() || request.headers.get("x-real-ip") || null;
  const userAgent = request.headers.get("user-agent")?.slice(0, 500) || null;

  const { error } = await admin.rpc("registrar_aceite_termos", {
    p_user_id: user.id,
    p_versao: TERMS_VERSION,
    p_ip: ip,
    p_user_agent: userAgent,
  });
  if (error) {
    console.error("[termos] falha ao registrar aceite", error.code);
    return fail("Não foi possível registrar o aceite.", 500);
  }
  return NextResponse.json({ ok: true, version: TERMS_VERSION });
}
