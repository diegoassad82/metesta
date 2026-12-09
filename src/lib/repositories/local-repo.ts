import { LOCAL_STORAGE_KEY, WAITLIST_STORAGE_KEY } from "@/lib/constants";
import { createInitialLocalState } from "@/lib/seed";
import type { AppDataState, MetestaRepository, WaitlistInput } from "@/lib/repositories/types";

function isBrowser() {
  return typeof window !== "undefined";
}

export function createLocalRepository(): MetestaRepository {
  return {
    mode: "local",

    async load() {
      if (!isBrowser()) return createInitialLocalState();
      try {
        const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
        if (!raw) {
          const initial = createInitialLocalState();
          localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(initial));
          return initial;
        }
        const parsed = JSON.parse(raw) as AppDataState;
        if (!parsed.profiles?.length || !parsed.posts?.length) {
          return createInitialLocalState();
        }
        return parsed;
      } catch {
        return createInitialLocalState();
      }
    },

    async save(state) {
      if (!isBrowser()) return;
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(state));
    },

    async joinWaitlist(input: WaitlistInput) {
      if (!isBrowser()) return { ok: true };
      try {
        const prev = JSON.parse(localStorage.getItem(WAITLIST_STORAGE_KEY) || "[]");
        localStorage.setItem(
          WAITLIST_STORAGE_KEY,
          JSON.stringify([{ ...input, created_at: new Date().toISOString() }, ...prev])
        );
        return { ok: true };
      } catch {
        return { ok: false, error: "Não foi possível salvar localmente." };
      }
    },
  };
}
