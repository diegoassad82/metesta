import { getAccessToken } from "@/lib/supabase/auth";
import { getSupabaseEnv } from "@/lib/supabase/config";
import type { AppDataState, MetestaRepository, WaitlistInput } from "@/lib/repositories/types";
import type { AuditLogEntry, Connection, ModerationReport, Post, Profile, Review } from "@/lib/types";

/**
 * Repositório preparado para o schema em 001_init_metesta_mvp.sql.
 * Se as tabelas ainda não existirem (migration não rodada), `probe` falha
 * e a fachada cai automaticamente no repositório local.
 */
export function createSupabaseRepository(): MetestaRepository | null {
  const { url, anonKey, isConfigured } = getSupabaseEnv();
  if (!isConfigured || typeof window === "undefined") return null;

  async function rest<T>(
    path: string,
    init?: RequestInit & { prefer?: string }
  ): Promise<{ data: T | null; error: string | null; status: number }> {
    const token = (await getAccessToken().catch(() => null)) || anonKey;
    const headers: Record<string, string> = {
      apikey: anonKey,
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      ...(init?.prefer ? { Prefer: init.prefer } : {}),
    };
    try {
      const res = await fetch(`${url}/rest/v1/${path}`, {
        ...init,
        headers: { ...headers, ...(init?.headers as Record<string, string>) },
      });
      if (res.status === 204) return { data: null, error: null, status: res.status };
      const text = await res.text();
      if (!res.ok) return { data: null, error: text || res.statusText, status: res.status };
      return { data: text ? (JSON.parse(text) as T) : null, error: null, status: res.status };
    } catch (e) {
      return { data: null, error: e instanceof Error ? e.message : "network", status: 0 };
    }
  }

  return {
    mode: "supabase",

    async probe() {
      const { error, status } = await rest<unknown>("posts?select=id&limit=1");
      // 404 / PGRST205 = tabela inexistente; 401/403 = auth/RLS mas tabela existe
      if (status === 404 || (error && /does not exist|PGRST205|relation/i.test(error))) {
        return false;
      }
      if (status === 0) return false;
      return true;
    },

    async load() {
      const [profiles, posts, connections, reviews, ledger, reports, audit] = await Promise.all([
        rest<Profile[]>("profiles?select=*&order=created_at.desc"),
        rest<Post[]>("posts?select=*&is_active=eq.true&order=created_at.desc"),
        rest<Connection[]>("connections_safe?select=*&order=created_at.desc"),
        rest<Review[]>("reviews?select=*&order=created_at.desc"),
        rest<import("@/lib/types").TestacoinLedgerEntry[]>(
          "testacoin_ledger?select=*&order=created_at.desc"
        ),
        // RLS 006: denúncias próprias (ou todas, se admin); audit_log só admin.
        rest<ModerationReport[]>("moderation_reports?select=*&order=created_at.desc"),
        rest<AuditLogEntry[]>("audit_log?select=*&order=created_at.desc&limit=200"),
      ]);

      if (profiles.error || posts.error) {
        throw new Error(profiles.error || posts.error || "Falha ao carregar Supabase");
      }

      return {
        sessionUserId: null,
        profiles: (profiles.data || []).map((p) => {
          const row = p as Profile & { account_role?: Profile["role"] };
          return {
            ...p,
            role: row.account_role ?? row.role ?? "member",
            testacoins_balance: p.testacoins_balance ?? 0,
          };
        }),
        posts: (posts.data || []).map((p) => ({
          ...p,
          tags: Array.isArray(p.tags) ? p.tags : [],
          testacoins_amount: p.testacoins_amount ?? 0,
          validation_what_to_test: p.validation_what_to_test ?? null,
          validation_where_fails: p.validation_where_fails ?? null,
          validation_expected_return: p.validation_expected_return ?? null,
          is_growth_contribution: Boolean(p.is_growth_contribution),
          dynamic_kind:
            p.dynamic_kind === "relampago" || p.dynamic_kind === "desafio"
              ? p.dynamic_kind
              : "padrao",
          available_now: Boolean(p.available_now),
          estimated_hours: p.estimated_hours ?? null,
          urgent_window: Boolean(p.urgent_window),
          urgent_window_hours: p.urgent_window_hours ?? null,
          reverse_auction: Boolean(p.reverse_auction),
        })),
        connections: (connections.data || []).map((c) => ({
          ...c,
          testacoins_amount: c.testacoins_amount ?? 0,
          estimated_hours: c.estimated_hours ?? null,
        })),
        reviews: (reviews.data || []).map((r) => ({ ...r, is_hidden: Boolean(r.is_hidden) })),
        testacoinLedger: ledger.data || [],
        reports: reports.data || [],
        auditLog: audit.data || [],
        adminReauthUntil: null,
      };
    },

    async save(_state: AppDataState) {
      void _state;
      // Intencionalmente vazio: um upsert do estado inteiro violaria as RLS.
      // Cada ação grava via supabase-mutations.ts (chamado pelo app-store).
    },

    async joinWaitlist(input: WaitlistInput) {
      const { error, status } = await rest("lista_espera", {
        method: "POST",
        prefer: "return=minimal",
        body: JSON.stringify(input),
      });
      if (error || (status && status >= 400)) {
        return { ok: false, error: error || "Falha ao salvar na lista_espera" };
      }
      return { ok: true };
    },
  };
}
