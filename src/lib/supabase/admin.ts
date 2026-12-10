import { createClient as createSupabaseClient, type SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseEnv } from "@/lib/supabase/config";

/** Cliente com service role. Só em rotas de servidor; nunca importar em componentes client. */
export function createAdminClient(): SupabaseClient | null {
  const { url } = getSupabaseEnv();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !key) return null;
  return createSupabaseClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

export const IDENTITY_BUCKET = "identity-docs";
