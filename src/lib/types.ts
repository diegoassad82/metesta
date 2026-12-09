export type ActingType = "oferecer" | "procurar" | "ambos";
export type VerificationStatus =
  | "nao_enviado"
  | "pendente"
  | "verificado"
  | "rejeitado";
export type PostType = "oferta" | "busca";
export type FormatType = "remoto" | "presencial" | "hibrido";
export type ConnectionStatus =
  | "pendente"
  | "aceita"
  | "concluida"
  | "recusada"
  | "cancelada";

export type TestacoinEntryType = "credito" | "debito" | "ajuste";
export type DynamicKind = "padrao" | "relampago" | "desafio";

export interface Profile {
  id: string;
  full_name: string;
  city: string | null;
  state_uf: string | null;
  bio: string | null;
  acting_type: ActingType;
  contact_channel: string | null;
  verification_status: VerificationStatus;
  reputation_avg: number;
  reputation_count: number;
  /** Crédito interno de troca comunitária (sem conversão automática em dinheiro). */
  testacoins_balance: number;
  terms_accepted_at: string | null;
  avatar_url: string | null;
  created_at: string;
}

export interface Post {
  id: string;
  author_id: string;
  title: string;
  post_type: PostType;
  category: string;
  tags: string[];
  description: string;
  format: FormatType;
  availability: string | null;
  city: string | null;
  state_uf: string | null;
  /** Oferta = recompensa ao prestador; Busca = custo para quem pede ajuda. */
  testacoins_amount: number;
  /** Roteiro de Validação em 3 Pontos (opcional; típico em buscas/testes). */
  validation_what_to_test: string | null;
  validation_where_fails: string | null;
  validation_expected_return: string | null;
  /** Destaque: contribuição ao crescimento profissional da comunidade. */
  is_growth_contribution: boolean;
  /** Dinâmica ativa: padrão, Teste Relâmpago ou Desafio de Solução. */
  dynamic_kind: DynamicKind;
  /** Disponibilidade imediata para destaque no ranking/feed. */
  available_now: boolean;
  terms_accepted: boolean;
  is_active: boolean;
  created_at: string;
  author?: Profile;
}

export interface Connection {
  id: string;
  post_id: string;
  requester_id: string;
  owner_id: string;
  status: ConnectionStatus;
  message: string;
  scope_summary: string;
  agreed_contact: string | null;
  testacoins_amount: number;
  terms_accepted: boolean;
  created_at: string;
  accepted_at: string | null;
  completed_at: string | null;
  post?: Post;
  requester?: Profile;
  owner?: Profile;
}

export interface Review {
  id: string;
  connection_id: string;
  reviewer_id: string;
  reviewee_id: string;
  rating: number;
  comment: string;
  had_voluntary_gratification: boolean;
  interest_in_job_or_partnership: boolean;
  created_at: string;
  reviewer?: Profile;
}

export interface TestacoinLedgerEntry {
  id: string;
  profile_id: string;
  connection_id: string | null;
  entry_type: TestacoinEntryType;
  amount: number;
  balance_after: number;
  description: string;
  created_at: string;
}

export interface MatchResult {
  post: Post;
  score: number;
  reasons: string[];
}
