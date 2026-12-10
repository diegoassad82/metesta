import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";

/** Link de descadastro dos e-mails da Lista VIP (LGPD). */
export async function GET(req: NextRequest) {
  const codigo = (req.nextUrl.searchParams.get("c") || "").replace(/[^a-z0-9]/g, "").slice(0, 16);
  const admin = createAdminClient();
  if (codigo && admin) {
    await admin
      .from("lista_vip_origem")
      .update({ descadastrado_em: new Date().toISOString(), email_proximo_em: null })
      .eq("codigo", codigo)
      .is("descadastrado_em", null);
  }
  return new NextResponse(
    "<!doctype html><meta charset=utf-8><title>Me Testa</title><body style=\"font-family:sans-serif;padding:40px;text-align:center\"><h1>Pronto.</h1><p>Você não vai mais receber os e-mails da Lista VIP.</p><a href=\"/\">Voltar ao Me Testa</a></body>",
    { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } }
  );
}
