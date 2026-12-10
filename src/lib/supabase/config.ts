export function getSupabaseEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || "";
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() || "";
  return { url, anonKey, isConfigured: Boolean(url && anonKey) };
}

export function isDemoMode() {
  return !getSupabaseEnv().isConfigured;
}

/** Login de demonstração: sempre no modo local; com Supabase só via NEXT_PUBLIC_DEMO_LOGIN=1. */
export function isProductionDeploy() {
  return process.env.NEXT_PUBLIC_VERCEL_ENV === "production";
}

/** Em produção, cair no modo local significa Supabase mal configurado: não oferecer login demo. */
export function isMisconfiguredProduction(mode: "local" | "supabase") {
  return mode === "local" && isProductionDeploy() && process.env.NEXT_PUBLIC_DEMO_LOGIN?.trim() !== "1";
}

export function isDemoLoginEnabled(mode: "local" | "supabase") {
  if (isMisconfiguredProduction(mode)) return false;
  return mode === "local" || process.env.NEXT_PUBLIC_DEMO_LOGIN?.trim() === "1";
}
