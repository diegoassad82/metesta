import { describe, expect, it } from "vitest";
import {
  createConnectionInState,
  createPostInState,
  createReviewInState,
  deletePostInState,
  transitionConnectionInState,
  updatePostInState,
  upsertProfile,
} from "@/lib/repositories/local-data";
import { createInitialLocalState, LOCAL_USER_ID } from "@/lib/seed";
import { makePost, makeProfile } from "@/test/fixtures";

describe("local-data CRUD", () => {
  it("cria e atualiza perfil", () => {
    let state = createInitialLocalState();
    const profile = makeProfile({ id: "new-user", full_name: "Nova Pessoa" });
    state = upsertProfile(state, profile);
    expect(state.profiles.some((p) => p.id === "new-user")).toBe(true);
    state = upsertProfile(state, { ...profile, bio: "Atualizado" });
    expect(state.profiles.find((p) => p.id === "new-user")?.bio).toBe("Atualizado");
  });

  it("CRUD de posts oferta/busca", () => {
    let state = createInitialLocalState();
    state = createPostInState(state, LOCAL_USER_ID, {
      title: "Nova oferta de copy",
      post_type: "oferta",
      category: "Copy",
      tags: ["Copy"],
      description: "Reescrevo landing em escopo curto voluntário.",
      format: "remoto",
    });
    const created = state.posts[0];
    expect(created.post_type).toBe("oferta");
    expect(created.author_id).toBe(LOCAL_USER_ID);

    state = updatePostInState(state, created.id, { title: "Oferta revisada" });
    expect(state.posts.find((p) => p.id === created.id)?.title).toBe("Oferta revisada");

    state = deletePostInState(state, created.id);
    expect(state.posts.find((p) => p.id === created.id)?.is_active).toBe(false);
  });

  it("conexões: pendente → aceita (contato) → concluida; recusa e cancelamento", () => {
    let state = createInitialLocalState();
    const post = makePost({
      id: "post-owner",
      author_id: LOCAL_USER_ID,
      post_type: "oferta",
    });
    state = { ...state, posts: [post, ...state.posts] };

    const proposed = createConnectionInState(state, {
      post,
      requesterId: "00000000-0000-4000-8000-000000000005",
      message: "Quero testar",
      scope_summary: "1 sessão",
    });
    expect(proposed.error).toBeUndefined();
    state = proposed.state;
    const connId = proposed.connection!.id;

    // solicitante não pode aceitar
    const denied = transitionConnectionInState(
      state,
      connId,
      "aceita",
      "00000000-0000-4000-8000-000000000005"
    );
    expect(denied.error).toMatch(/dono/i);

    const accepted = transitionConnectionInState(state, connId, "aceita", LOCAL_USER_ID);
    expect(accepted.error).toBeUndefined();
    expect(accepted.connection?.status).toBe("aceita");
    expect(accepted.connection?.agreed_contact).toBeTruthy();
    state = accepted.state;

    const done = transitionConnectionInState(state, connId, "concluida", LOCAL_USER_ID);
    expect(done.connection?.status).toBe("concluida");
  });

  it("avaliações atualizam reputação do reviewee", () => {
    const state = createInitialLocalState();
    const reviewee = "00000000-0000-4000-8000-000000000003";
    const beforeCount = state.reviews.filter((r) => r.reviewee_id === reviewee).length;
    const result = createReviewInState(state, {
      connection_id: "conn-3",
      reviewer_id: "00000000-0000-4000-8000-000000000004",
      reviewee_id: reviewee,
      rating: 5,
      comment: "Excelente entrega",
      had_voluntary_gratification: true,
      interest_in_job_or_partnership: true,
    });
    expect(result.error).toBeUndefined();
    const after = result.state.profiles.find((p) => p.id === reviewee)!;
    expect(after.reputation_count).toBe(beforeCount + 1);
    expect(after.reputation_avg).toBeGreaterThan(0);
  });

  it("liquida o valor acordado só na conclusão e bloqueia saldo insuficiente", () => {
    let state = createInitialLocalState();
    // conn-2: local user resgata oferta da Mariana (acordo 30 TC registrado)
    const beforeMe = state.profiles.find((p) => p.id === LOCAL_USER_ID)!.testacoins_balance;
    const beforeMariana = state.profiles.find(
      (p) => p.id === "00000000-0000-4000-8000-000000000002"
    )!.testacoins_balance;

    const done = transitionConnectionInState(state, "conn-2", "concluida", LOCAL_USER_ID);
    expect(done.error).toBeUndefined();
    state = done.state;
    const afterMe = state.profiles.find((p) => p.id === LOCAL_USER_ID)!.testacoins_balance;
    const afterMariana = state.profiles.find(
      (p) => p.id === "00000000-0000-4000-8000-000000000002"
    )!.testacoins_balance;
    expect(afterMe).toBe(beforeMe - 30);
    expect(afterMariana).toBe(beforeMariana + 30);
    const credit = state.testacoinLedger.find(
      (e) => e.connection_id === "conn-2" && e.entry_type === "credito"
    );
    expect(credit).toBeTruthy();
    expect(credit!.description).toMatch(/acordo concluído · 30 TC/i);
    expect(credit!.description.toLowerCase()).not.toMatch(/hora|gorjeta/);

    // oferta cara sem saldo
    state = {
      ...state,
      profiles: state.profiles.map((p) =>
        p.id === LOCAL_USER_ID ? { ...p, testacoins_balance: 5 } : p
      ),
      posts: [
        makePost({
          id: "post-caro",
          author_id: "00000000-0000-4000-8000-000000000008",
          post_type: "oferta",
          testacoins_amount: 50,
        }),
        ...state.posts,
      ],
    };
    const blocked = createConnectionInState(state, {
      post: state.posts[0],
      requesterId: LOCAL_USER_ID,
      message: "quero",
      scope_summary: "1",
    });
    expect(blocked.error).toMatch(/Saldo insuficiente/i);
  });
});
