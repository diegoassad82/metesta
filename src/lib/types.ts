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
/** Conta única. Contratante e Contratado são papéis da troca, não contas separadas. */
export type AccountRole = "member" | "admin";
export type ExchangeSide = "contratante" | "contratado";
export type ReportTargetType = "post" | "review" | "profile";
export type ReportStatus = "aberta" | "resolvida";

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
  /** Ausente em dados antigos: tratar como member. */
  role?: AccountRole;
  suspended_at?: string | null;
  suspension_reason?: string | null;
  /** Faltas (no-show) confirmadas pela moderação. */
  no_show_count?: number;
  /** Só da própria conta (my_account). */
  verification_reason?: string | null;
  verification_updated_at?: string | null;
  verification_submitted_at?: string | null;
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
  /** Oferta: total convertido das horas registradas. Busca: 0 na vitrine. */
  testacoins_amount: number;
  /** Horas registradas por quem oferece. Não é relógio correndo. */
  estimated_hours?: number | null;
  /** Quanto o serviço custaria fora do Me Testa, em R$ (informado por quem publica). */
  valor_referencia_brl?: number | null;
  /** Janela curta para teste ou validação. */
  urgent_window?: boolean;
  urgent_window_hours?: number | null;
  /** Demanda que recebe propostas comparáveis de quem oferece. */
  reverse_auction?: boolean;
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
  /** Sai da vitrine nesta data se não for renovado. */
  expires_at?: string | null;
  expired_at?: string | null;
  /** Rascunho publicado automaticamente quando a verificação é aprovada. */
  awaiting_verification?: boolean;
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
  /** Horas estimadas na proposta, quando a demanda é leilão reverso ou a oferta já precifica em horas. */
  estimated_hours?: number | null;
  terms_accepted: boolean;
  created_at: string;
  accepted_at: string | null;
  completed_at: string | null;
  requester_confirmed_at?: string | null;
  owner_confirmed_at?: string | null;
  confirm_requested_at?: string | null;
  disputed_at?: string | null;
  disputed_by?: string | null;
  dispute_reason?: string | null;
  dispute_resolved_at?: string | null;
  dispute_resolution?: string | null;
  auto_released_at?: string | null;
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
  /** Oculta da vitrine após moderação. Ausente = visível. */
  is_hidden?: boolean;
  reviewer?: Profile;
}

export interface ModerationReport {
  id: string;
  reporter_id: string;
  target_type: ReportTargetType;
  target_id: string;
  reason: string;
  status: ReportStatus;
  created_at: string;
  resolved_at: string | null;
  resolved_by: string | null;
}

export interface AuditLogEntry {
  id: string;
  actor_id: string;
  action: string;
  target_type: string;
  target_id: string;
  reason: string;
  created_at: string;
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
