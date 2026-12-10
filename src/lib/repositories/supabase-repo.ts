import { getAccessToken } from "@/lib/supabase/auth";
import { getSupabaseEnv } from "@/lib/supabase/config";
import type { AppDataState, MetestaRepository, WaitlistInput } from "@/lib/repositories/types";
import type { AuditLogEntry, Connection, ModerationReport, Post, Profile, Review } from "@/lib/types";

/**
 * Repositório preparado para o schema em 001_init_metesta_mvp.sql.
 * Se as tabelas ainda não existirem (migration não rodada), `probe` falha
 * e a fachada cai automaticamente no repositório local.
 */
const PUBLIC_PROFILE_COLUMNS =
  "id,full_name,city,state_uf,bio,acting_type,verification_status,reputation_avg,reputation_count,avatar_url,created_at";

type PrivateAccount = {
  id: string;
  testacoins_balance: number;
  role: Profile["role"];
  suspended_at: string | null;
  suspension_reason: string | null;
  terms_accepted_at: string | null;
  contact_channel: string | null;
  verification_reason?: string | null;
  verification_updated_at?: string | null;
  verification_submitted_at?: string | null;
};

type AdminProfileRow = {
  id: string;
  account_role: Profile["role"];
  suspended_at: string | null;
  suspension_reason: string | null;
  terms_accepted_at: string | null;
  testacoins_balance: number;
};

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
        // Grants de coluna (011_api_grants): só as colunas públicas são legíveis.
        rest<Profile[]>(`profiles?select=${PUBLIC_PROFILE_COLUMNS},no_show_count&order=created_at.desc`).then((r) =>
          // Antes da migration 014 a coluna não existe: cai para as colunas antigas.
          r.error && /no_show_count/.test(r.error)
            ? rest<Profile[]>(`profiles?select=${PUBLIC_PROFILE_COLUMNS}&order=created_at.desc`)
            : r
        ),
        // RLS devolve as ativas + as próprias (rascunhos/expiradas); a vitrine filtra is_active.
        rest<Post[]>("posts?select=*&order=created_at.desc"),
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

      // Campos privados da própria conta (saldo, papel, termos, contato) vêm de RPCs security definer.
      const account = (await getAccessToken().catch(() => null))
        ? await rest<PrivateAccount | null>("rpc/my_account", { method: "POST", body: "{}" })
        : { data: null };
      const mine = account.data;
      const adminRows =
        mine?.role === "admin"
          ? (await rest<AdminProfileRow[]>("rpc/admin_profiles", { method: "POST", body: "{}" })).data || []
          : [];
      const privateById = new Map<string, Partial<Profile>>();
      for (const r of adminRows) {
        privateById.set(r.id, {
          role: r.account_role,
          suspended_at: r.suspended_at,
          suspension_reason: r.suspension_reason,
          terms_accepted_at: r.terms_accepted_at,
          testacoins_balance: r.testacoins_balance,
        });
      }
      if (mine?.id) {
        privateById.set(mine.id, {
          ...privateById.get(mine.id),
          role: mine.role,
          suspended_at: mine.suspended_at,
          suspension_reason: mine.suspension_reason,
          terms_accepted_at: mine.terms_accepted_at,
          testacoins_balance: mine.testacoins_balance,
          contact_channel: mine.contact_channel,
          verification_reason: mine.verification_reason ?? null,
          verification_updated_at: mine.verification_updated_at ?? null,
          verification_submitted_at: mine.verification_submitted_at ?? null,
        });
      }

      return {
        sessionUserId: null,
        profiles: (profiles.data || []).map((p) => {
          const extra = privateById.get(p.id) || {};
          return {
            ...p,
            contact_channel: null,
            terms_accepted_at: null,
            ...extra,
            role: extra.role ?? "member",
            testacoins_balance: extra.testacoins_balance ?? 0,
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
