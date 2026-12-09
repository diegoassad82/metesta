import type { Post, Profile } from "@/lib/types";

export function makeProfile(overrides: Partial<Profile> = {}): Profile {
  return {
    id: "user-a",
    full_name: "Ana Tester",
    city: "São Paulo",
    state_uf: "SP",
    bio: "QA humana",
    acting_type: "ambos",
    contact_channel: "ana@local.test",
    verification_status: "verificado",
    reputation_avg: 0,
    reputation_count: 0,
    terms_accepted_at: new Date().toISOString(),
    avatar_url: null,
    created_at: new Date().toISOString(),
    ...overrides,
  };
}

export function makePost(overrides: Partial<Post> = {}): Post {
  return {
    id: "post-a",
    author_id: "user-a",
    title: "Oferta de teste",
    post_type: "oferta",
    category: "QA",
    tags: ["Teste de MVP", "Validação de IA"],
    description: "Descrição objetiva do escopo para validação humana.",
    format: "remoto",
    availability: "agora",
    city: "São Paulo",
    state_uf: "SP",
    terms_accepted: true,
    is_active: true,
    created_at: new Date().toISOString(),
    ...overrides,
  };
}
