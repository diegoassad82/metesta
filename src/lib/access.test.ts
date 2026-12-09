import { describe, expect, it } from "vitest";
import {
  actorFromProfile,
  canAssignRole,
  canModerate,
  canPropose,
  exchangeSideForNewPost,
  exchangeSideOnConnection,
  EXCHANGE_SIDE_LABEL,
  sanitizeOwnProfilePatch,
  visibleAgreedContact,
} from "@/lib/access";
import { LOCAL_MODE_NOTICE, TERMS_BULLETS } from "@/lib/constants";
import { applyAdminAction, fileReportInState, patchOwnPostInState } from "@/lib/repositories/local-data";
import { ADMIN_USER_ID, createInitialLocalState, LOCAL_USER_ID } from "@/lib/seed";
import { TESTACOINS_NOTICE } from "@/lib/testacoins";
import { makeConnection, makePost, makeProfile } from "@/test/fixtures";

describe("Papel dual na mesma conta", () => {
  const me = "user-me";

  it("a mesma pessoa é Contratado na oferta e Contratante na busca", () => {
    const oferta = makePost({ post_type: "oferta", author_id: me });
    const busca = makePost({ id: "busca", post_type: "busca", author_id: me });
    const asExecutor = makeConnection({ owner_id: me, requester_id: "outro", post_id: oferta.id });
    const asDemander = makeConnection({
      id: "c2",
      owner_id: me,
      requester_id: "outro",
      post_id: busca.id,
    });
    expect(exchangeSideForNewPost("oferta")).toBe("contratado");
    expect(exchangeSideForNewPost("busca")).toBe("contratante");
    expect(exchangeSideOnConnection(oferta, asExecutor, me)).toBe("contratado");
    expect(exchangeSideOnConnection(busca, asDemander, me)).toBe("contratante");
    expect(exchangeSideOnConnection(oferta, asExecutor, "outro")).toBe("contratante");
    expect(exchangeSideOnConnection(busca, asDemander, "outro")).toBe("contratado");
    expect(exchangeSideOnConnection(oferta, asExecutor, "intruso")).toBeNull();
  });
});

describe("Bloqueio de acesso indevido", () => {
  it("contato só aparece para as partes depois do aceite", () => {
    const pending = makeConnection({ status: "pendente", agreed_contact: "segredo@test" });
    const active = makeConnection({ status: "aceita", agreed_contact: "segredo@test" });
    expect(visibleAgreedContact("user-b", pending)).toBeNull();
    expect(visibleAgreedContact("intruso", active)).toBeNull();
    expect(visibleAgreedContact(null, active)).toBeNull();
    expect(visibleAgreedContact("user-a", active)).toBe("segredo@test");
  });

  it("membro não edita publicação de terceiro nem eleva o próprio papel", () => {
    const state = createInitialLocalState();
    const foreign = state.posts.find((p) => p.author_id !== LOCAL_USER_ID)!;
    const edited = patchOwnPostInState(state, LOCAL_USER_ID, foreign.id, { title: "Invadido" });
    expect(edited.error).toMatch(/quem publicou/i);
    expect(edited.state.posts.find((p) => p.id === foreign.id)?.title).toBe(foreign.title);

    const me = state.profiles.find((p) => p.id === LOCAL_USER_ID)!;
    const safe = sanitizeOwnProfilePatch(
      {
        full_name: "Nome novo",
        role: "admin",
        testacoins_balance: 9999,
        reputation_avg: 5,
        verification_status: "verificado",
        suspended_at: null,
      },
      me
    );
    expect(safe.full_name).toBe("Nome novo");
    expect(safe).not.toHaveProperty("role");
    expect(safe).not.toHaveProperty("testacoins_balance");
    expect(safe).not.toHaveProperty("verification_status");
  });

  it("visitante e conta suspensa não propõem", () => {
    const post = makePost({ author_id: "outro", is_active: true });
    expect(canPropose(actorFromProfile(null), post).ok).toBe(false);
    const suspended = makeProfile({
      id: "suspenso",
      suspended_at: new Date().toISOString(),
      verification_status: "verificado",
      terms_accepted_at: new Date().toISOString(),
    });
    expect(canPropose(actorFromProfile(suspended), post).ok).toBe(false);
  });

  it("terceiro não denuncia o próprio post", () => {
    let state = createInitialLocalState();
    const own = state.posts.find((p) => p.author_id === LOCAL_USER_ID)!;
    const denied = fileReportInState(state, LOCAL_USER_ID, {
      target_type: "post",
      target_id: own.id,
      reason: "Isso é meu e não cabe denúncia",
    });
    expect(denied.error).toMatch(/outra pessoa/i);

    const foreign = state.posts.find((p) => p.author_id !== LOCAL_USER_ID)!;
    const filed = fileReportInState(state, LOCAL_USER_ID, {
      target_type: "post",
      target_id: foreign.id,
      reason: "Conteúdo fora das regras da comunidade",
    });
    expect(filed.error).toBeUndefined();
    state = filed.state;
    expect(state.reports[0]?.status).toBe("aberta");
  });
});

describe("Moderação", () => {
  it("admin sem sessão confirmada não suspende e não muda o próprio papel", () => {
    const state = createInitialLocalState();
    const blocked = applyAdminAction(state, ADMIN_USER_ID, {
      type: "suspend",
      targetId: LOCAL_USER_ID,
      reason: "Conduta incompatível com os termos",
    });
    expect(blocked.error).toMatch(/sessão de moderação/i);

    const member = applyAdminAction(state, LOCAL_USER_ID, {
      type: "set_role",
      targetId: LOCAL_USER_ID,
      role: "admin",
      reason: "Quero ser admin agora mesmo",
    });
    expect(member.error).toMatch(/moderação/i);
    expect(canModerate(actorFromProfile(state.profiles.find((p) => p.id === LOCAL_USER_ID)), null).ok).toBe(
      false
    );
  });

  it("admin com sessão confirmada suspende outra conta e grava o log", () => {
    const state = {
      ...createInitialLocalState(),
      adminReauthUntil: new Date(Date.now() + 60_000).toISOString(),
    };
    const done = applyAdminAction(state, ADMIN_USER_ID, {
      type: "suspend",
      targetId: LOCAL_USER_ID,
      reason: "Conduta incompatível com os termos",
    });
    expect(done.error).toBeUndefined();
    expect(done.state.profiles.find((p) => p.id === LOCAL_USER_ID)?.suspended_at).toBeTruthy();
    expect(done.state.auditLog[0]).toMatchObject({
      actor_id: ADMIN_USER_ID,
      action: "suspend",
      target_type: "profile",
      target_id: LOCAL_USER_ID,
    });

    const selfRole = applyAdminAction(done.state, ADMIN_USER_ID, {
      type: "set_role",
      targetId: ADMIN_USER_ID,
      role: "member",
      reason: "Tentativa de alterar o próprio papel",
    });
    expect(selfRole.error).toMatch(/próprio papel/i);
    expect(canAssignRole(actorFromProfile(state.profiles.find((p) => p.id === ADMIN_USER_ID)), ADMIN_USER_ID, state.adminReauthUntil).ok).toBe(
      false
    );
  });
});

describe("Textos vigentes", () => {
  it("avisos de interface não usam o termo proibido nem aviso de migration", () => {
    const copy = [LOCAL_MODE_NOTICE, TESTACOINS_NOTICE, ...TERMS_BULLETS, ...Object.values(EXCHANGE_SIDE_LABEL)].join(
      " "
    );
    expect(copy.toLowerCase()).not.toMatch(/gorjeta/);
    expect(copy.toLowerCase()).not.toMatch(/migration/);
  });
});
