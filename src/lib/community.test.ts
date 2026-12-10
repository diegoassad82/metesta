import { describe, expect, it } from "vitest";
import { statsFromState } from "@/lib/community";
import type { Connection, Post, Profile } from "@/lib/types";

describe("statsFromState", () => {
  it("soma saldos ativos e ranqueia quem mais trocou", () => {
    const profiles = [
      { id: "a", full_name: "Ana", testacoins_balance: 30, verification_status: "verificado" },
      { id: "b", full_name: "Bia", testacoins_balance: 10, verification_status: "pendente" },
      { id: "c", full_name: "Caio", testacoins_balance: 99, suspended_at: "x", verification_status: "verificado" },
    ] as Profile[];
    const connections = [
      { requester_id: "a", owner_id: "b", status: "concluida", completed_at: null },
      { requester_id: "a", owner_id: "c", status: "concluida", completed_at: null },
    ] as Connection[];
    const s = statsFromState({ profiles, posts: [{ is_active: true } as Post], connections });
    expect(s.circulating).toBe(40);
    expect(s.verified_members).toBe(1);
    expect(s.completed_exchanges).toBe(2);
    expect(s.top_contributors.map((t) => t.full_name)).toEqual(["Ana", "Bia"]);
  });
});
