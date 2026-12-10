import { describe, expect, it } from "vitest";
import { deliveryState, isVerificationOverdue, postLifecycle, verificationDeadline } from "@/lib/lifecycle";
import type { Connection, Post } from "@/lib/types";

const post = (p: Partial<Post>) => ({ is_active: true, ...p }) as Post;
const conn = (c: Partial<Connection>) =>
  ({ requester_id: "r", owner_id: "o", status: "aceita", ...c }) as Connection;

describe("verificação", () => {
  it("prazo é 48h após o envio", () => {
    expect(verificationDeadline("2026-12-10T00:00:00Z")?.toISOString()).toBe("2026-12-12T00:00:00.000Z");
    expect(verificationDeadline(null)).toBeNull();
    expect(isVerificationOverdue(47)).toBe(false);
    expect(isVerificationOverdue(48)).toBe(true);
  });
});

describe("postLifecycle", () => {
  const now = Date.parse("2026-12-10T00:00:00Z");
  it("classifica rascunho, expirado e dias restantes", () => {
    expect(postLifecycle(post({ awaiting_verification: true, is_active: false }), now).kind).toBe("rascunho");
    expect(postLifecycle(post({ is_active: false, expired_at: "x" }), now).kind).toBe("expirado");
    expect(postLifecycle(post({ expires_at: "2026-12-13T12:00:00Z" }), now)).toEqual({ kind: "ativo", daysLeft: 4 });
  });
});

describe("deliveryState", () => {
  it("mostra quem confirmou e a liberação automática", () => {
    const c = conn({ owner_confirmed_at: "x", confirm_requested_at: "2026-12-01T00:00:00Z" });
    const forReq = deliveryState(c, "r");
    expect(forReq.kind).toBe("outro_confirmou");
    expect(forReq.kind === "outro_confirmou" && forReq.autoReleaseAt?.toISOString()).toBe("2026-12-08T00:00:00.000Z");
    expect(deliveryState(c, "o").kind).toBe("voce_confirmou");
  });
  it("contestação tem prioridade", () => {
    expect(deliveryState(conn({ disputed_at: "x", disputed_by: "r" }), "r")).toEqual({ kind: "contestada", byMe: true });
    expect(deliveryState(conn({}), "r").kind).toBe("aguardando_ambos");
  });
});
