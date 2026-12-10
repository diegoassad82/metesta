import { describe, expect, it } from "vitest";
import { connectionEmail, connectionEventFromRow, verificationDecided } from "@/lib/notify/templates";

describe("connectionEventFromRow", () => {
  it("prioriza contestação e confirmação pendente", () => {
    expect(connectionEventFromRow({ status: "aceita", disputed_at: "x" })).toBe("contestada");
    expect(connectionEventFromRow({ status: "aceita", owner_confirmed_at: "x" })).toBe("confirmacao");
    expect(connectionEventFromRow({ status: "cancelada", disputed_at: "x", dispute_resolved_at: "y" })).toBe(
      "contestacao_resolvida"
    );
  });
  it("mapeia status simples", () => {
    expect(connectionEventFromRow({ status: "pendente" })).toBe("proposta");
    expect(connectionEventFromRow({ status: "aceita" })).toBe("aceita");
    expect(connectionEventFromRow({ status: "concluida" })).toBe("concluida");
  });
});

describe("templates", () => {
  it("inclui o motivo da recusa e o link de reenvio", () => {
    const t = verificationDecided("Ana Souza", "rejeitado", "Documento ilegível");
    expect(t.text).toContain("Olá, Ana!");
    expect(t.text).toContain("Documento ilegível");
    expect(t.text).toContain("/conta");
  });
  it("explica a liberação automática na confirmação", () => {
    const t = connectionEmail("confirmacao", { name: "Bruno", otherName: "Ana", title: "Revisão de CV" });
    expect(t.subject).toContain("Revisão de CV");
    expect(t.text).toContain("7 dias");
  });
});
