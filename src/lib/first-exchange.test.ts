import { describe, expect, it } from "vitest";
import { firstExchangeProgress, starterMatches } from "@/lib/first-exchange";
import type { Connection, Post, Profile } from "@/lib/types";

const me = { id: "me", city: "Recife", verification_status: "verificado" } as Profile;
const post = (id: string, p: Partial<Post>) =>
  ({ id, author_id: "x", is_active: true, post_type: "oferta", format: "remoto", tags: [], created_at: id, ...p }) as Post;

describe("firstExchangeProgress", () => {
  it("acompanha verificação, oferta, proposta e conclusão", () => {
    const posts = [post("1", { author_id: "me", is_active: false, awaiting_verification: true })];
    const conns = [{ requester_id: "me", owner_id: "x", status: "pendente" } as Connection];
    expect(firstExchangeProgress(me, posts, conns)).toEqual({
      verified: true,
      hasOffer: true,
      hasConnection: true,
      done: false,
    });
  });
});

describe("starterMatches", () => {
  it("sem publicações próprias, prioriza a cidade e ignora as minhas", () => {
    const posts = [
      post("a", { city: "São Paulo", format: "presencial" }),
      post("b", { city: "Recife", format: "presencial" }),
      post("c", { author_id: "me" }),
      post("d", { is_active: false }),
    ];
    const res = starterMatches({ ...me }, posts.filter((p) => p.author_id !== "me"), 3);
    expect(res.map((m) => m.post.id)).toEqual(["b", "a"]);
  });
});
