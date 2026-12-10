import { suggestMatches } from "@/lib/matching";
import type { Connection, MatchResult, Post, Profile } from "@/lib/types";

/** Habilidades simples para quem acha que "não tem o que oferecer". */
export const STARTER_SKILLS = [
  "Revisão de currículo",
  "Simulação de entrevista",
  "Aula de Excel básico",
  "Feedback em pitch ou apresentação",
  "Revisão de texto",
  "Ajuda com redes sociais",
  "Conversa de mentoria na minha área",
  "Teste de usabilidade de app ou site",
];

export type FirstExchangeProgress = {
  verified: boolean;
  hasOffer: boolean;
  hasConnection: boolean;
  done: boolean;
};

export function firstExchangeProgress(me: Profile, posts: Post[], connections: Connection[]): FirstExchangeProgress {
  const mine = connections.filter((c) => c.requester_id === me.id || c.owner_id === me.id);
  return {
    verified: me.verification_status === "verificado",
    hasOffer: posts.some((p) => p.author_id === me.id && p.post_type === "oferta"),
    hasConnection: mine.some((c) => c.status === "pendente" || c.status === "aceita" || c.status === "concluida"),
    done: mine.some((c) => c.status === "concluida"),
  };
}

/** 3 sugestões prontas: matches das minhas publicações ou, sem elas, ofertas/buscas próximas. */
export function starterMatches(me: Profile, posts: Post[], limit = 3): MatchResult[] {
  const mine = posts.filter((p) => p.author_id === me.id);
  const fromMine = mine.length ? suggestMatches(mine, posts, me, limit) : [];
  if (fromMine.length >= limit) return fromMine.slice(0, limit);
  const seen = new Set(fromMine.map((m) => m.post.id));
  const nearby = posts
    .filter((p) => p.is_active && p.author_id !== me.id && !seen.has(p.id))
    .sort((a, b) => {
      const local = (p: Post) => (me.city && p.city === me.city ? 1 : 0) + (p.format === "remoto" ? 0.5 : 0);
      return local(b) - local(a) || (a.created_at < b.created_at ? 1 : -1);
    })
    .slice(0, limit - fromMine.length)
    .map((post) => ({
      post,
      score: 0,
      reasons: [me.city && post.city === me.city ? `Na sua cidade (${post.city})` : "Aberta a novas pessoas"],
    }));
  return [...fromMine, ...nearby];
}
