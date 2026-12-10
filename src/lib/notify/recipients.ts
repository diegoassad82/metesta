import type { SupabaseClient } from "@supabase/supabase-js";

export async function emailOf(admin: SupabaseClient, profileId: string): Promise<string | null> {
  const { data } = await admin.auth.admin.getUserById(profileId);
  return data.user?.email ?? null;
}

export async function namesOf(admin: SupabaseClient, ids: string[]): Promise<Map<string, string>> {
  const { data } = await admin.from("profiles").select("id, full_name").in("id", ids);
  return new Map((data ?? []).map((p: { id: string; full_name: string }) => [p.id, p.full_name]));
}
