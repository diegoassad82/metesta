"use client";

import type { Session, SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import { getSupabaseEnv } from "@/lib/supabase/config";

let browserClient: SupabaseClient | null = null;

export function getBrowserClient(): SupabaseClient | null {
  if (typeof window === "undefined" || !getSupabaseEnv().isConfigured) return null;
  if (!browserClient) browserClient = createClient();
  return browserClient;
}

export type AuthResult = { ok: boolean; error?: string; needsConfirmation?: boolean };

function translateAuthError(message: string): string {
  if (/invalid login credentials/i.test(message)) return "E-mail ou senha incorretos.";
  if (/email not confirmed/i.test(message)) return "Confirme seu e-mail antes de entrar.";
  if (/already registered|already exists/i.test(message)) return "Este e-mail já tem conta. Use Entrar.";
  if (/password should be at least/i.test(message)) return "A senha precisa ter pelo menos 6 caracteres.";
  if (/rate limit/i.test(message)) return "Muitas tentativas. Aguarde um pouco e tente de novo.";
  return message;
}

export async function signInWithEmail(email: string, password: string): Promise<AuthResult> {
  const supabase = getBrowserClient();
  if (!supabase) return { ok: false, error: "Supabase não configurado." };
  const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
  if (error) return { ok: false, error: translateAuthError(error.message) };
  return { ok: true };
}

export async function signUpWithEmail(input: {
  email: string;
  password: string;
  fullName: string;
  phone: string;
}): Promise<AuthResult> {
  if (!getBrowserClient()) return { ok: false, error: "Supabase não configurado." };
  try {
    const res = await fetch("/api/cadastro", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    const data = (await res.json()) as AuthResult;
    if (!data.ok) return { ok: false, error: translateAuthError(data.error || "Não foi possível criar a conta.") };
    return { ok: true, needsConfirmation: data.needsConfirmation };
  } catch {
    return { ok: false, error: "Falha de conexão. Tente de novo." };
  }
}

export async function signOutRemote(): Promise<void> {
  await getBrowserClient()?.auth.signOut();
}

export async function getAccessToken(): Promise<string | null> {
  const supabase = getBrowserClient();
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? null;
}

export function onAuthChange(
  cb: (event: string, session: Session | null) => void
): () => void {
  const supabase = getBrowserClient();
  if (!supabase) return () => {};
  const { data } = supabase.auth.onAuthStateChange((event, session) => cb(event, session));
  return () => data.subscription.unsubscribe();
}
