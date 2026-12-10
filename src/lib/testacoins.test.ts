import { describe, expect, it } from "vitest";
import {
  canAfford,
  formatAgreementLabel,
  ledgerDescriptionForAgreement,
  normalizeAgreedTestacoins,
  partiesForSettlement,
  settleTestacoinsOnCompletion,
  TESTACOINS_NOTICE,
} from "@/lib/testacoins";
import { hoursToTestacoins, showcaseTestacoins } from "@/lib/pricing";
import { makeConnection, makePost, makeProfile } from "@/test/fixtures";

describe("TestaCoins — valor acordado na plataforma", () => {
  it("normaliza valor acordado sem depender de horas", () => {
    expect(normalizeAgreedTestacoins(25.9)).toBe(25);
    expect(normalizeAgreedTestacoins(-3)).toBe(0);
    expect(normalizeAgreedTestacoins("40")).toBe(40);
    expect(formatAgreementLabel(30)).toBe("30 TestaCoins");
    expect(hoursToTestacoins(5)).toBe(25);
    expect(showcaseTestacoins(makePost({ post_type: "oferta", testacoins_amount: 25 }))).toBe(25);
    expect(showcaseTestacoins(makePost({ post_type: "busca", testacoins_amount: 40 }))).toBeNull();
  });

  it("bloqueia saldo insuficiente para o acordo", () => {
    const res = canAfford(10, 25);
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.error).toMatch(/Saldo insuficiente|valor menor/i);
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

  it("só credita o valor acordado na conclusão e registra no extrato", () => {
    const owner = makeProfile({ id: "owner", testacoins_balance: 50 });
    const req = makeProfile({ id: "req", testacoins_balance: 80 });
    const post = makePost({
      id: "p1",
      author_id: "owner",
      post_type: "oferta",
      testacoins_amount: 20, // sugestão do post
      title: "Consultoria",
    });
    // acordo diferente do post (valor combinado)
    const done = makeConnection({
      id: "c1",
      post_id: "p1",
      owner_id: "owner",
      requester_id: "req",
      status: "concluida",
      testacoins_amount: 30,
      scope_summary: "1 sessão remota acordada",
    });

    const tooEarly = settleTestacoinsOnCompletion({
      profiles: [owner, req],
      ledger: [],
      connection: { ...done, status: "aceita" },
      post,
    });
    expect(tooEarly.ok).toBe(false);

    const settled = settleTestacoinsOnCompletion({
      profiles: [owner, req],
      ledger: [],
      connection: done,
      post,
    });
    expect(settled.ok).toBe(true);
    if (!settled.ok) return;
    expect(settled.amount).toBe(30);
    expect(settled.profiles.find((p) => p.id === "owner")?.testacoins_balance).toBe(80);
    expect(settled.profiles.find((p) => p.id === "req")?.testacoins_balance).toBe(50);
    expect(settled.ledger[0].description).toMatch(/acordo concluído · 30 TC/i);
    expect(settled.ledger[0].description).toMatch(/1 sessão remota acordada/i);
    expect(settled.ledger.map((e) => e.description).join(" ").toLowerCase()).not.toMatch(
      /hora|rel[oó]gio|gorjeta/
    );

    const again = settleTestacoinsOnCompletion({
      profiles: settled.profiles,
      ledger: settled.ledger,
      connection: done,
      post,
    });
    expect(again.ok).toBe(true);
    if (again.ok) expect(again.amount).toBe(0);
  });

  it("aviso de crédito interno não usa gorjeta e separa horas registradas de relógio", () => {
    expect(TESTACOINS_NOTICE.toLowerCase()).not.toMatch(/gorjeta/);
    expect(TESTACOINS_NOTICE).toMatch(/horas/i);
    expect(TESTACOINS_NOTICE).toMatch(/relógio/i);
    expect(TESTACOINS_NOTICE).toMatch(/acordado entre as partes/i);
    expect(TESTACOINS_NOTICE).toMatch(/sem vínculo empregatício/i);
    expect(TESTACOINS_NOTICE).toMatch(/sem cobrança obrigatória/i);
    expect(TESTACOINS_NOTICE).toMatch(/gratificação financeira/i);
    expect(
      ledgerDescriptionForAgreement({
        entryType: "credito",
        amount: 10,
        postTitle: "X",
        scopeSummary: "escopo",
      }).toLowerCase()
    ).not.toMatch(/hora|gorjeta/);
  });
});
