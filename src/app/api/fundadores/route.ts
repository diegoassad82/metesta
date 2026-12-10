import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { FOUNDER_SLOTS } from "@/lib/launch";
import { getSupabaseEnv } from "@/lib/supabase/config";

export const revalidate = 300;

/** Vagas de Membro Fundador para o contador da landing. */
export async function GET() {
  const { url, anonKey, isConfigured } = getSupabaseEnv();
  const fallback = { slots: FOUNDER_SLOTS, taken: 0 };
  if (!isConfigured) return NextResponse.json(fallback);
  const client = createClient(url, anonKey, { auth: { persistSession: false } });
  const { data, error } = await client.rpc("founders_status");
  return NextResponse.json(error || !data ? fallback : data);
}
