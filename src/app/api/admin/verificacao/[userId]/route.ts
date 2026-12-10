import { NextResponse } from "next/server";
import { decryptText } from "@/lib/identity/crypto";
import { formatBrPhone, formatCpf } from "@/lib/identity/br-docs";
import { requireModerator } from "@/lib/identity/moderator";

export async function GET(_req: Request, ctx: { params: Promise<{ userId: string }> }) {
  const { userId } = await ctx.params;
  const gate = await requireModerator();
  if (!gate.ok) return gate.response;

  const [{ data: idp }, { data: docs }] = await Promise.all([
    gate.admin.from("identity_private").select("cpf_enc, phone_enc, submitted_at").eq("profile_id", userId).maybeSingle(),
    gate.admin
      .from("identity_documents")
      .select("id, kind, mime_type, size_bytes, created_at")
      .eq("profile_id", userId)
      .order("created_at", { ascending: false }),
  ]);

  console.info("[admin] dados de identidade acessados", { by: gate.userId, target: userId });
  return NextResponse.json(
    {
      ok: true,
      cpf: idp?.cpf_enc ? formatCpf(decryptText(idp.cpf_enc)) : null,
      phone: idp?.phone_enc ? formatBrPhone(decryptText(idp.phone_enc).slice(3)) : null,
      submitted_at: idp?.submitted_at ?? null,
      documents: docs ?? [],
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}
