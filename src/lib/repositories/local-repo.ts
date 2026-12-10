import { LOCAL_STORAGE_KEY, WAITLIST_STORAGE_KEY } from "@/lib/constants";
import { createInitialLocalState } from "@/lib/seed";
import type { AppDataState, MetestaRepository, WaitlistInput } from "@/lib/repositories/types";
import type { Connection, Post, Profile, TestacoinLedgerEntry } from "@/lib/types";

function isBrowser() {
  return typeof window !== "undefined";
}

/** Normaliza estado legado (pré-TestaCoins) sem apagar dados do usuário. */
export function normalizeAppState(raw: Partial<AppDataState> | null | undefined): AppDataState {
  const fallback = createInitialLocalState();
  if (!raw?.profiles?.length || !raw?.posts?.length) return fallback;

  const profiles: Profile[] = raw.profiles.map((p) => ({
    ...p,
    testacoins_balance:
      typeof p.testacoins_balance === "number" && p.testacoins_balance >= 0
        ? p.testacoins_balance
        : 50,
  }));

  const posts: Post[] = raw.posts.map((p) => ({
    ...p,
    testacoins_amount:
      typeof p.testacoins_amount === "number" && p.testacoins_amount >= 0
        ? p.testacoins_amount
        : 20,
    validation_what_to_test: p.validation_what_to_test ?? null,
    validation_where_fails: p.validation_where_fails ?? null,
    validation_expected_return: p.validation_expected_return ?? null,
    is_growth_contribution: Boolean(p.is_growth_contribution),
    dynamic_kind:
      p.dynamic_kind === "relampago" || p.dynamic_kind === "desafio"
        ? p.dynamic_kind
        : "padrao",
    available_now: Boolean(p.available_now),
    estimated_hours: typeof p.estimated_hours === "number" ? p.estimated_hours : null,
    urgent_window: Boolean(p.urgent_window),
    urgent_window_hours:
      typeof p.urgent_window_hours === "number" ? p.urgent_window_hours : null,
    reverse_auction: Boolean(p.reverse_auction),
  }));

  const connections: Connection[] = (raw.connections || []).map((c) => ({
    ...c,
    testacoins_amount:
      typeof c.testacoins_amount === "number" && c.testacoins_amount >= 0
        ? c.testacoins_amount
        : posts.find((p) => p.id === c.post_id)?.testacoins_amount || 0,
    estimated_hours: typeof c.estimated_hours === "number" ? c.estimated_hours : null,
  }));

  const ledger: TestacoinLedgerEntry[] = Array.isArray(raw.testacoinLedger)
    ? raw.testacoinLedger
    : [];

  return {
    sessionUserId: raw.sessionUserId ?? null,
    profiles,
    posts,
    connections,
    reviews: (raw.reviews || []).map((r) => ({ ...r, is_hidden: Boolean(r.is_hidden) })),
    testacoinLedger: ledger,
    reports: Array.isArray(raw.reports) ? raw.reports : [],
    auditLog: Array.isArray(raw.auditLog) ? raw.auditLog : [],
    adminReauthUntil: raw.adminReauthUntil ?? null,
  };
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
        return normalizeAppState(JSON.parse(raw) as AppDataState);
      } catch {
        return createInitialLocalState();
      }
    },

    async save(state) {
      if (!isBrowser()) return;
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(normalizeAppState(state)));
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
