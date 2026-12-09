import { createLocalRepository } from "@/lib/repositories/local-repo";
import { createSupabaseRepository } from "@/lib/repositories/supabase-repo";
import type { AppDataState, MetestaRepository, WaitlistInput } from "@/lib/repositories/types";

let cached: MetestaRepository | null = null;
let resolvedMode: "local" | "supabase" = "local";

/** Reseta o cache (testes e troca de backend em runtime). */
export function resetRepositoryCache() {
  cached = null;
  resolvedMode = "local";
}

/**
 * Resolve o backend: tenta Supabase se envs existem e tabelas respondem;
 * caso contrário usa localStorage (MVP funcional sem migration executada).
 */
export async function resolveRepository(): Promise<MetestaRepository> {
  if (cached) return cached;

  const local = createLocalRepository();
  const remote = createSupabaseRepository();

  if (remote?.probe) {
    try {
      const ok = await remote.probe();
      if (ok) {
        cached = remote;
        resolvedMode = "supabase";
        return remote;
      }
    } catch {
      // fallback local
    }
  }

  cached = local;
  resolvedMode = "local";
  return local;
}

export function getResolvedMode() {
  return resolvedMode;
}

export async function loadAppState(): Promise<AppDataState> {
  const repo = await resolveRepository();
  return repo.load();
}

export async function persistAppState(state: AppDataState): Promise<void> {
  const repo = await resolveRepository();
  await repo.save(state);
}

export async function submitWaitlist(input: WaitlistInput) {
  const remote = createSupabaseRepository();
  if (remote) {
    const probed = remote.probe ? await remote.probe() : false;
    // lista_espera pode existir mesmo sem o restante do MVP
    const attempt = await remote.joinWaitlist(input);
    if (attempt.ok) return attempt;
    if (probed) return attempt;
  }
  const local = createLocalRepository();
  return local.joinWaitlist(input);
}

export type { AppDataState, MetestaRepository };
