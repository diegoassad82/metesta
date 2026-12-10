import type {
  AuditLogEntry,
  Connection,
  ConnectionStatus,
  FormatType,
  ModerationReport,
  Post,
  PostType,
  Profile,
  Review,
  TestacoinLedgerEntry,
} from "@/lib/types";

export interface AppDataState {
  sessionUserId: string | null;
  profiles: Profile[];
  posts: Post[];
  connections: Connection[];
  reviews: Review[];
  testacoinLedger: TestacoinLedgerEntry[];
  reports: ModerationReport[];
  auditLog: AuditLogEntry[];
  /** Sessão curta de moderação. Não eleva papel. */
  adminReauthUntil: string | null;
}

export type CreatePostInput = {
  title: string;
  post_type: PostType;
  category: string;
  tags: string[];
  description: string;
  format: FormatType;
  availability: string;
  city: string;
  state_uf: string;
  testacoins_amount: number;
};

export type ProposeConnectionInput = {
  post: Post;
  message: string;
  scope_summary: string;
  testacoins_amount?: number;
};

export type CreateReviewInput = {
  connection_id: string;
  reviewee_id: string;
  rating: number;
  comment: string;
  had_voluntary_gratification: boolean;
  interest_in_job_or_partnership: boolean;
};

export type WaitlistInput = {
  nome: string;
  contato: string;
  tipo_interesse: string;
  area_ou_talento: string;
  cidade_estado: string;
};

export interface MetestaRepository {
  readonly mode: "local" | "supabase";
  load(): Promise<AppDataState>;
  save(state: AppDataState): Promise<void>;
  /** Tenta backend real; retorna false se deve cair no local */
  probe?(): Promise<boolean>;
  joinWaitlist(input: WaitlistInput): Promise<{ ok: boolean; error?: string }>;
}

export type { ConnectionStatus, Profile, Post, Connection, Review, TestacoinLedgerEntry };
