import { describe, expect, it } from "vitest";
import {
  checkReciprocityGate,
  countCompletedDeliveries,
  hasActiveOfferWithTc,
  isConsumingAgreement,
  RECIPROCITY_ERROR_CODE,
} from "@/lib/reciprocity";
import {
  createConnectionInState,
  createPostInState,
  transitionConnectionInState,
} from "@/lib/repositories/local-data";
import { createInitialLocalState, LOCAL_USER_ID } from "@/lib/seed";
import { makeConnection, makePost } from "@/test/fixtures";

describe("Reciprocidade após a 1.ª entrega concluída", () => {
  it("contadores: 0 concluídas e oferta ativa no seed local", () => {
    const state = createInitialLocalState();
    expect(countCompletedDeliveries(LOCAL_USER_ID, state.connections)).toBe(0);
    expect(hasActiveOfferWithTc(LOCAL_USER_ID, state.posts)).toBe(true);
    expect(isConsumingAgreement(makePost({ post_type: "oferta" }))).toBe(true);
    expect(isConsumingAgreement(makePost({ post_type: "busca" }))).toBe(false);
  });

  it("1) usuário com 0 entregas concluídas consegue propor e concluir o 1.º acordo", () => {
    let state = createInitialLocalState();
    // remove ofertas ativas do local user (não deve bloquear o 1.º)
    state = {
      ...state,
      posts: state.posts.map((p) =>
        p.author_id === LOCAL_USER_ID && p.post_type === "oferta"
          ? { ...p, is_active: false }
          : p
      ),
    };
    expect(countCompletedDeliveries(LOCAL_USER_ID, state.connections)).toBe(0);
    expect(hasActiveOfferWithTc(LOCAL_USER_ID, state.posts)).toBe(false);

    const target = state.posts.find((p) => p.id === "post-helena-1")!;
    const gate = checkReciprocityGate({
      userId: LOCAL_USER_ID,
      posts: state.posts,
      connections: state.connections,
      targetPost: target,
    });
    expect(gate.ok).toBe(true);

    const proposed = createConnectionInState(state, {
      post: target,
      requesterId: LOCAL_USER_ID,
      message: "Quero a 1ª sessão de mentoria/pitch",
      scope_summary: "1 revisão de pitch",
      testacoins_amount: 25,
    });
    expect(proposed.error).toBeUndefined();
    state = proposed.state;

    const accepted = transitionConnectionInState(
      state,
      proposed.connection!.id,
      "aceita",
      target.author_id,
      "canal@demo"
    );
    expect(accepted.error).toBeUndefined();
    state = accepted.state;

    const done = transitionConnectionInState(
      state,
      proposed.connection!.id,
      "concluida",
      LOCAL_USER_ID
    );
    expect(done.error).toBeUndefined();
    expect(countCompletedDeliveries(LOCAL_USER_ID, done.state.connections)).toBe(1);
  });

  it("2) após 1 entrega e sem oferta ativa, bloqueia novo acordo de consumo com aviso", () => {
    let state = createInitialLocalState();
    // conclui conn-2 (local resgata Mariana) e desativa ofertas do local
    const done = transitionConnectionInState(state, "conn-2", "concluida", LOCAL_USER_ID);
    expect(done.error).toBeUndefined();
    state = {
      ...done.state,
      posts: done.state.posts.map((p) =>
        p.author_id === LOCAL_USER_ID && p.post_type === "oferta"
          ? { ...p, is_active: false }
          : p
      ),
    };
    expect(countCompletedDeliveries(LOCAL_USER_ID, state.connections)).toBe(1);
    expect(hasActiveOfferWithTc(LOCAL_USER_ID, state.posts)).toBe(false);

    const target = state.posts.find((p) => p.id === "post-helena-1")!;
    const gate = checkReciprocityGate({
      userId: LOCAL_USER_ID,
      posts: state.posts,
      connections: state.connections,
      targetPost: target,
    });
    expect(gate.ok).toBe(false);
    if (!gate.ok) {
      expect(gate.code).toBe(RECIPROCITY_ERROR_CODE);
      expect(gate.error).toMatch(/oferta|contribuição|mentoria|currículo/i);
    }

    const blocked = createConnectionInState(state, {
      post: target,
      requesterId: LOCAL_USER_ID,
      message: "Quero mais uma troca",
      scope_summary: "1 sessão",
      testacoins_amount: 20,
    });
    expect(blocked.error).toMatch(/oferta ativa|Testacoins|mentoria|currículo/i);

    // propor em busca (não consome TC do solicitante) continua liberado
    const busca = state.posts.find((p) => p.id === "post-diego-1")!;
    const helping = createConnectionInState(state, {
      post: busca,
      requesterId: LOCAL_USER_ID,
      message: "Posso validar o agente",
      scope_summary: "1 sessão remota",
      testacoins_amount: 35,
    });
    expect(helping.error).toBeUndefined();
  });

  it("3) após cadastrar ≥1 oferta ativa, o bloqueio é liberado", () => {
    let state = createInitialLocalState();
    const done = transitionConnectionInState(state, "conn-2", "concluida", LOCAL_USER_ID);
    state = {
      ...done.state,
      posts: done.state.posts.map((p) =>
        p.author_id === LOCAL_USER_ID && p.post_type === "oferta"
          ? { ...p, is_active: false }
          : p
      ),
      // limpa propostas anteriores no helena para não colidir
      connections: done.state.connections.filter((c) => c.post_id !== "post-helena-1"),
    };

    state = createPostInState(state, LOCAL_USER_ID, {
      title: "Ofereço revisão de portfólio e orientação de carreira",
      post_type: "oferta",
      category: "Carreira",
      tags: ["mentoria", "portfólio"],
      description:
        "Contribuição genuína: revisão de currículo/portfólio e feedback prático de mercado.",
      format: "remoto",
      testacoins_amount: 20,
    });
    expect(hasActiveOfferWithTc(LOCAL_USER_ID, state.posts)).toBe(true);

    const target = state.posts.find((p) => p.id === "post-helena-1")!;
    const gate = checkReciprocityGate({
      userId: LOCAL_USER_ID,
      posts: state.posts,
      connections: state.connections,
      targetPost: target,
    });
    expect(gate.ok).toBe(true);

    const allowed = createConnectionInState(state, {
      post: target,
      requesterId: LOCAL_USER_ID,
      message: "Agora com oferta ativa, quero combinar mentoria",
      scope_summary: "1 sessão",
      testacoins_amount: 25,
    });
    expect(allowed.error).toBeUndefined();
    expect(allowed.connection?.status).toBe("pendente");
  });

  it("gate puro: concluída alheia não conta para o usuário", () => {
    const connections = [
      makeConnection({
        id: "x",
        status: "concluida",
        requester_id: "other-a",
        owner_id: "other-b",
      }),
    ];
    expect(countCompletedDeliveries(LOCAL_USER_ID, connections)).toBe(0);
  });
});
