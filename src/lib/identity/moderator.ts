import { NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

type Gate =
  | { ok: true; admin: SupabaseClient; userId: string }
  | { ok: false; response: NextResponse };

export async function requireModerator(): Promise<Gate> {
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
  if (!admin || !process.env.METESTA_ENCRYPTION_KEY) return deny("Verificação indisponível.", 503);
  return { ok: true, admin, userId: auth.user.id };
}
