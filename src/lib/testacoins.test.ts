import { describe, expect, it } from "vitest";
import {
  canAfford,
  partiesForSettlement,
  settleTestacoinsOnCompletion,
} from "@/lib/testacoins";
import { makeConnection, makePost, makeProfile } from "@/test/fixtures";

describe("Testacoins — regras de negócio", () => {
  it("bloqueia saldo insuficiente", () => {
    const res = canAfford(10, 25);
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error).toMatch(/Saldo insuficiente/i);
    expect(canAfford(25, 25).ok).toBe(true);
  });

  it("define pagador/recebedor por tipo de post", () => {
    const oferta = makePost({ post_type: "oferta", author_id: "owner" });
    const connOferta = makeConnection({
      owner_id: "owner",
      requester_id: "req",
      post_id: oferta.id,
    });
    expect(partiesForSettlement(oferta, connOferta)).toEqual({
      payerId: "req",
      payeeId: "owner",
    });

    const busca = makePost({ post_type: "busca", author_id: "owner" });
    const connBusca = makeConnection({
      owner_id: "owner",
      requester_id: "helper",
      post_id: busca.id,
    });
    expect(partiesForSettlement(busca, connBusca)).toEqual({
      payerId: "owner",
      payeeId: "helper",
    });
  });

  it("só credita na conclusão e atualiza ledger", () => {
    const owner = makeProfile({ id: "owner", testacoins_balance: 50 });
    const req = makeProfile({ id: "req", testacoins_balance: 80 });
    const post = makePost({
      id: "p1",
      author_id: "owner",
      post_type: "oferta",
      testacoins_amount: 30,
      title: "Consultoria",
    });
    const pending = makeConnection({
      id: "c1",
      post_id: "p1",
      owner_id: "owner",
      requester_id: "req",
      status: "aceita",
      testacoins_amount: 30,
    });

    const tooEarly = settleTestacoinsOnCompletion({
      profiles: [owner, req],
      ledger: [],
      connection: pending,
      post,
    });
    expect(tooEarly.ok).toBe(false);

    const done = { ...pending, status: "concluida" as const };
    const settled = settleTestacoinsOnCompletion({
      profiles: [owner, req],
      ledger: [],
      connection: done,
      post,
    });
    expect(settled.ok).toBe(true);
    if (!settled.ok) return;
    expect(settled.profiles.find((p) => p.id === "owner")?.testacoins_balance).toBe(80);
    expect(settled.profiles.find((p) => p.id === "req")?.testacoins_balance).toBe(50);
    expect(settled.ledger).toHaveLength(2);
    expect(settled.ledger.some((e) => e.entry_type === "credito")).toBe(true);
    expect(settled.ledger.some((e) => e.entry_type === "debito")).toBe(true);

    // idempotente
    const again = settleTestacoinsOnCompletion({
      profiles: settled.profiles,
      ledger: settled.ledger,
      connection: done,
      post,
    });
    expect(again.ok).toBe(true);
    if (again.ok) expect(again.amount).toBe(0);
  });

  it("não usa o termo gorjeta na mensagem de crédito", () => {
    const notice = settleTestacoinsOnCompletion({
      profiles: [
        makeProfile({ id: "a", testacoins_balance: 100 }),
        makeProfile({ id: "b", testacoins_balance: 100 }),
      ],
      ledger: [],
      connection: makeConnection({
        id: "cx",
        owner_id: "a",
        requester_id: "b",
        status: "concluida",
        testacoins_amount: 10,
      }),
      post: makePost({ author_id: "a", post_type: "oferta" }),
    });
    expect(notice.ok).toBe(true);
    if (!notice.ok) return;
    const blob = JSON.stringify(notice.ledger).toLowerCase();
    expect(blob).not.toMatch(/gorjeta/);
  });
});
