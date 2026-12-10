import type { AppDataState } from "@/lib/repositories/types";

export const BALANCE_CAP = 200;
export const FIRST_EXCHANGE_BONUS = 10;

export type CommunityStats = {
  circulating: number;
  held: number;
  fund_balance: number;
  balance_cap: number;
  first_exchange_bonus: number;
  completed_exchanges: number;
  verified_members: number;
  active_posts: number;
  top_contributors: { id: string; full_name: string; exchanges: number }[];
};

/** Mesmo formato da RPC community_stats, a partir do estado local (modo demonstração). */
export function statsFromState(s: Pick<AppDataState, "profiles" | "posts" | "connections">, now = Date.now()): CommunityStats {
  const active = s.profiles.filter((p) => !p.suspended_at);
  const done = s.connections.filter((c) => c.status === "concluida");
  const recent = done.filter((c) => !c.completed_at || now - Date.parse(c.completed_at) < 90 * 24 * 3600 * 1000);
  const counts = new Map<string, number>();
  for (const c of recent) for (const id of [c.requester_id, c.owner_id]) counts.set(id, (counts.get(id) || 0) + 1);
  const top = [...counts.entries()]
    .map(([id, exchanges]) => ({ id, exchanges, full_name: active.find((p) => p.id === id)?.full_name || "" }))
    .filter((t) => t.full_name)
    .sort((a, b) => b.exchanges - a.exchanges || a.full_name.localeCompare(b.full_name))
    .slice(0, 5);
  return {
    circulating: active.reduce((sum, p) => sum + (p.testacoins_balance || 0), 0),
    held: 0,
    fund_balance: 0,
    balance_cap: BALANCE_CAP,
    first_exchange_bonus: FIRST_EXCHANGE_BONUS,
    completed_exchanges: done.length,
    verified_members: active.filter((p) => p.verification_status === "verificado").length,
    active_posts: s.posts.filter((p) => p.is_active).length,
    top_contributors: top,
  };
}
