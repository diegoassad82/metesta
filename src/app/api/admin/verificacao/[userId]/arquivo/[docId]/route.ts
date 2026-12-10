import { NextResponse } from "next/server";
import { decryptBytes } from "@/lib/identity/crypto";
import { IDENTITY_BUCKET } from "@/lib/supabase/admin";
import { requireModerator } from "@/lib/identity/moderator";

export async function GET(_req: Request, ctx: { params: Promise<{ userId: string; docId: string }> }) {
  const { userId, docId } = await ctx.params;
  const gate = await requireModerator();
  if (!gate.ok) return gate.response;

  const { data: doc } = await gate.admin
    .from("identity_documents")
    .select("storage_path, mime_type")
    .eq("id", docId)
    .eq("profile_id", userId)
    .maybeSingle();
  if (!doc) return NextResponse.json({ ok: false, error: "Arquivo não encontrado." }, { status: 404 });

  const { data: blob, error } = await gate.admin.storage.from(IDENTITY_BUCKET).download(doc.storage_path);
  if (error || !blob) return NextResponse.json({ ok: false, error: "Falha ao ler arquivo." }, { status: 500 });

  const plain = decryptBytes(Buffer.from(await blob.arrayBuffer()));
  return new NextResponse(new Uint8Array(plain), {
    headers: {
      "Content-Type": doc.mime_type,
      "Content-Disposition": "inline",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
