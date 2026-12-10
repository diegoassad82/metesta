import { describe, expect, it } from "vitest";
import {
  LAUNCH_AT,
  countBy,
  isEmail,
  makeReferralCode,
  normalizeContato,
  origemLabel,
  parseOrigem,
  proximoEnvio,
} from "@/lib/marketing";
import { vipEmail } from "@/lib/marketing/emails";

describe("marketing", () => {
  it("lê UTMs e ref com caracteres seguros", () => {
    const o = parseOrigem(new URLSearchParams("utm_source=LinkedIn&utm_medium=<b>post&ref=abc123xyz9999999999"));
    expect(o).toEqual({ utm_source: "linkedin", utm_medium: "bpost", utm_campaign: null, ref: "abc123xyz9999999" });
  });

  it("normaliza contato", () => {
    expect(normalizeContato(" Ana@Email.com ")).toBe("ana@email.com");
    expect(normalizeContato("(11) 99999-9999")).toBe("11999999999");
    expect(isEmail("(11) 99999-9999")).toBe(false);
  });

  it("gera código de convite com 8 caracteres sem ambíguos", () => {
    const code = makeReferralCode();
    expect(code).toMatch(/^[a-hj-km-np-z2-9]{8}$/);
  });

  it("agenda a sequência até o lançamento", () => {
    const now = new Date("2026-12-12T12:00:00Z");
    const a = proximoEnvio(0, now);
    expect(a.etapa).toBe(1);
    expect(a.proximo).toBe("2026-12-15T12:00:00.000Z");
    const b = proximoEnvio(1, now);
    expect(b).toEqual({ etapa: 2, proximo: "2026-12-16T12:00:00.000Z" });
    expect(proximoEnvio(2, now)).toEqual({ etapa: 3, proximo: LAUNCH_AT });
    expect(proximoEnvio(3, now)).toEqual({ etapa: 4, proximo: null });
    const late = proximoEnvio(2, new Date("2027-01-05T00:00:00Z"));
    expect(late.proximo).toBe("2027-01-06T00:00:00.000Z");
  });

  it("conta origem com indicação acima de UTM", () => {
    const rows = [
      { indicado_por: "x", utm_source: "linkedin" },
      { indicado_por: null, utm_source: "linkedin" },
      { indicado_por: null, utm_source: null },
      { indicado_por: null, utm_source: "linkedin" },
    ];
    expect(countBy(rows, origemLabel)).toEqual([
      { key: "linkedin", total: 2 },
      { key: "indicacao", total: 1 },
      { key: "direto", total: 1 },
    ]);
  });

  it("e-mails seguem o guia da marca e têm descadastro", () => {
    for (const etapa of [0, 1, 2, 3]) {
      const m = vipEmail(etapa, { nome: "Ana Souza", codigo: "abcd2345" });
      expect(m.text).toContain("descadastrar?c=abcd2345");
      expect(m.text).toMatch(/^Oi, Ana!/);
      expect(m.text.toLowerCase()).not.toMatch(/de graça|voluntári|contrata/);
      expect(m.text).not.toMatch(/Testacoins/);
    }
  });
});

import { AGENTES, resumoAgentes, statusAgente } from "@/lib/marketing/agentes";

describe("agentes", () => {
  it("lista os 7 agentes do plano", () => {
    expect(AGENTES.map((a) => a.numero)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it("calcula status pela última entrega", () => {
    const now = Date.parse("2026-12-10T12:00:00Z");
    expect(statusAgente(null, now)).toBe("aguardando");
    expect(statusAgente("2026-12-09T12:00:00Z", now)).toBe("ativo");
    expect(statusAgente("2026-11-01T12:00:00Z", now)).toBe("parado");
  });

  it("resume entregas de cada agente", () => {
    const r = resumoAgentes(
      [
        { agente: "redator", status: "rascunho", created_at: "2026-12-10T10:00:00Z" },
        { agente: "redator", status: "publicado", created_at: "2026-12-09T10:00:00Z", publicado_em: "2026-12-10T11:00:00Z" },
      ],
      [{ updated_at: "2026-12-08T10:00:00Z" }],
      [{ email_etapa: 2, created_at: "2026-12-07T10:00:00Z" }, { email_etapa: 0, created_at: "2026-12-07T10:00:00Z" }]
    );
    const by = Object.fromEntries(r.map((a) => [a.id, a]));
    expect(by.redator.entregas).toBe(2);
    expect(by.publicador).toMatchObject({ entregas: 1, ultima: "2026-12-10T11:00:00Z" });
    expect(by.nutricao.entregas).toBe(2);
    expect(by.prospector.entregas).toBe(1);
    expect(by.analista.status).toBe("aguardando");
  });
});
