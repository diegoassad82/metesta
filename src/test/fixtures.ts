import type { Connection, Post, Profile } from "@/lib/types";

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
    testacoins_balance: 100,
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
    testacoins_amount: 25,
    validation_what_to_test: null,
    validation_where_fails: null,
    validation_expected_return: null,
    is_growth_contribution: false,
    dynamic_kind: "padrao",
    available_now: false,
    terms_accepted: true,
    is_active: true,
    created_at: new Date().toISOString(),
    ...overrides,
  };
}

export function makeConnection(overrides: Partial<Connection> = {}): Connection {
  return {
    id: "conn-a",
    post_id: "post-a",
    requester_id: "user-b",
    owner_id: "user-a",
    status: "aceita",
    message: "Quero testar",
    scope_summary: "1 sessão",
    agreed_contact: "canal@test",
    testacoins_amount: 25,
    terms_accepted: true,
    created_at: new Date().toISOString(),
    accepted_at: new Date().toISOString(),
    completed_at: null,
    ...overrides,
  };
}
