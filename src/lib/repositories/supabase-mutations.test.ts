import { describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { adminRpcArgs, runRemoteOp } from "@/lib/repositories/supabase-mutations";
import type { Connection, Post } from "@/lib/types";

type Call = { table?: string; method: string; args: unknown[] };

function mockClient(error: { message: string } | null = null) {
  const calls: Call[] = [];
  const result = { error };
  const builder = (table: string) => {
    const chain = {
      insert: (...args: unknown[]) => (
        calls.push({ table, method: "insert", args }),
        Object.assign(Promise.resolve(result), {
          select: () => ({ single: () => Promise.resolve({ data: error ? null : { id: "conn-real" }, error }) }),
        })
      ),
      upsert: (...args: unknown[]) => (calls.push({ table, method: "upsert", args }), Promise.resolve(result)),
      update: (...args: unknown[]) => {
        calls.push({ table, method: "update", args });
        return { eq: (...eqArgs: unknown[]) => (calls.push({ table, method: "eq", args: eqArgs }), Promise.resolve(result)) };
      },
    };
    return chain;
  };
  const client = {
    from: vi.fn(builder),
    rpc: vi.fn((...args: unknown[]) => (calls.push({ method: "rpc", args }), Promise.resolve(result))),
  } as unknown as SupabaseClient;
  return { client, calls };
}

const post = {
  id: "post-local",
  author_id: "u1",
  title: "Teste",
  post_type: "oferta",
  category: "dev",
  tags: ["react"],
  description: "desc",
  format: "remoto",
  availability: null,
  city: null,
  state_uf: null,
  testacoins_amount: 20,
  estimated_hours: 2,
  validation_what_to_test: null,
  validation_where_fails: null,
  validation_expected_return: null,
  is_growth_contribution: false,
  dynamic_kind: "padrao",
  available_now: false,
  terms_accepted: true,
  is_active: true,
  created_at: "2026-01-01T00:00:00Z",
} satisfies Post;

describe("runRemoteOp", () => {
  it("publica post sem id local e com terms_accepted", async () => {
    const { client, calls } = mockClient();
    const res = await runRemoteOp(client, { kind: "insert_post", post });
    expect(res.ok).toBe(true);
    const row = calls[0].args[0] as Record<string, unknown>;
    expect(calls[0].table).toBe("posts");
    expect(row.id).toBeUndefined();
    expect(row.created_at).toBeUndefined();
    expect(row.author_id).toBe("u1");
    expect(row.terms_accepted).toBe(true);
  });

  it("propõe conexão sem status/contato (default do banco)", async () => {
    const { client, calls } = mockClient();
    const conn = {
      id: "conn-x",
      post_id: "p1",
      requester_id: "u2",
      owner_id: "u1",
      status: "pendente",
      message: "oi",
      scope_summary: "escopo",
      agreed_contact: null,
      testacoins_amount: 20,
      terms_accepted: true,
      created_at: "",
      accepted_at: null,
      completed_at: null,
    } satisfies Connection;
    const res = await runRemoteOp(client, { kind: "insert_connection", connection: conn });
    expect(res).toEqual({ ok: true, id: "conn-real" });
    const row = calls[0].args[0] as Record<string, unknown>;
    expect(row).not.toHaveProperty("status");
    expect(row).not.toHaveProperty("agreed_contact");
    expect(row).not.toHaveProperty("owner_id");
    expect(row.testacoins_amount).toBe(20);
  });

  it("concluir envia só o status (TestaCoins ficam com o trigger)", async () => {
    const { client, calls } = mockClient();
    await runRemoteOp(client, {
      kind: "transition_connection",
      id: "c1",
      status: "concluida",
      agreed_contact: "x",
    });
    expect(calls[0]).toMatchObject({ table: "connections", method: "update", args: [{ status: "concluida" }] });
    expect(calls[1].args).toEqual(["id", "c1"]);
    expect(calls.some((c) => c.table === "testacoin_ledger")).toBe(false);
  });

  it("aceite envia só status (grant de coluna)", async () => {
    const { client, calls } = mockClient();
    await runRemoteOp(client, { kind: "transition_connection", id: "c1", status: "aceita", agreed_contact: "zap" });
    expect(calls[0].args[0]).toEqual({ status: "aceita" });
  });

  it("perfil separa contato privado e ignora campos protegidos", async () => {
    const { client, calls } = mockClient();
    await runRemoteOp(client, {
      kind: "update_profile",
      profileId: "u1",
      patch: { full_name: "Ana", contact_channel: "ana@x", testacoins_balance: 999, role: "admin" },
    });
    expect(calls[0]).toMatchObject({ table: "profiles", method: "update", args: [{ full_name: "Ana" }] });
    expect(calls[2]).toMatchObject({
      table: "profile_private",
      method: "upsert",
      args: [{ profile_id: "u1", contact_channel: "ana@x" }],
    });
  });

  it("propaga erro de RLS", async () => {
    const { client } = mockClient({ message: "new row violates row-level security policy" });
    const res = await runRemoteOp(client, { kind: "insert_post", post });
    expect(res).toEqual({ ok: false, error: "new row violates row-level security policy" });
  });

  it("moderação usa a RPC admin_moderate", async () => {
    const { client, calls } = mockClient();
    await runRemoteOp(client, {
      kind: "admin",
      action: { type: "set_role", targetId: "u2", role: "admin", reason: "  motivo válido  " },
    });
    expect(calls[0].method).toBe("rpc");
    expect(calls[0].args[0]).toBe("admin_moderate");
    expect(calls[0].args[1]).toMatchObject({ p_action: "set_role", p_value: "admin", p_reason: "motivo válido" });
    expect(adminRpcArgs({ type: "hide_review", targetId: "r1", reason: "abusivo demais" })).toEqual({
      p_action: "hide_review",
      p_target_type: "review",
      p_target_id: "r1",
      p_reason: "abusivo demais",
      p_value: null,
    });
  });
});
