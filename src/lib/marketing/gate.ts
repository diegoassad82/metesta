import { NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

type Gate =
  | { ok: true; admin: SupabaseClient; userId: string }
  | { ok: false; response: NextResponse };

/** Igual a requireModerator, sem exigir a chave de criptografia de identidade. */
export async function requireCommunityAdmin(): Promise<Gate> {
  const deny = (error: string, status: number) => ({
    ok: false as const,
    response: NextResponse.json({ ok: false, error }, { status }),
  });
  const supabase = await createClient();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return deny("Entre para continuar.", 401);
  const { data: isAdmin } = await supabase.rpc("is_community_admin");
  if (isAdmin !== true) return deny("Acesso restrito à moderação.", 403);
  const admin = createAdminClient();
  if (!admin) return deny("Supabase indisponível.", 503);
  return { ok: true, admin, userId: auth.user.id };
}
