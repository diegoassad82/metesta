"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  getResolvedMode,
  loadAppState,
  persistAppState,
  submitWaitlist,
} from "@/lib/repositories";
import {
  getBrowserClient,
  onAuthChange,
  signInWithEmail,
  signOutRemote,
  signUpWithEmail,
  type AuthResult,
} from "@/lib/supabase/auth";
import {
  ADMIN_REAUTH_PHRASE,
  ADMIN_REAUTH_TTL_MS,
  accountRole,
  actorFromProfile,
  canPublish,
  canSaveDraft,
  sanitizeOwnProfilePatch,
} from "@/lib/access";
import {
  applyAdminAction,
  createConnectionInState,
  createPostInState,
  createReviewInState,
  fileReportInState,
  patchOwnPostInState,
  transitionConnectionInState,
  type AdminAction,
} from "@/lib/repositories/local-data";
import type { AppDataState } from "@/lib/repositories/types";
import { TERMS_VERSION } from "@/lib/terms";
import { runRemoteOp, type RemoteOp } from "@/lib/repositories/supabase-mutations";
import {
  ADMIN_USER_ID,
  createInitialLocalState,
  enrichSeedConnections,
  enrichSeedPosts,
  LOCAL_USER_ID,
} from "@/lib/seed";
import type {
  AuditLogEntry,
  Connection,
  ConnectionStatus,
  FormatType,
  ModerationReport,
  Post,
  PostType,
  Profile,
  ReportTargetType,
  Review,
  TestacoinLedgerEntry,
} from "@/lib/types";

interface AppContextValue {
  ready: boolean;
  mode: "local" | "supabase";
  me: Profile | null;
  profiles: Profile[];
  posts: Post[];
  connections: Connection[];
  reviews: Review[];
  testacoinLedger: TestacoinLedgerEntry[];
  myLedger: TestacoinLedgerEntry[];
  reports: ModerationReport[];
  auditLog: AuditLogEntry[];
  adminReauthUntil: string | null;
  isAdmin: boolean;
  /** Última falha ao gravar no Supabase (RLS/trigger). null quando ok ou modo local. */
  syncError: string | null;
  clearSyncError: () => void;
  signInLocal: (kind?: "member" | "admin") => void;
  signIn: (email: string, password: string) => Promise<AuthResult>;
  signUp: (input: { email: string; password: string; fullName: string; phone: string }) => Promise<AuthResult>;
  confirmAdminReauth: (phrase: string) => { ok: boolean; error?: string };
  signOut: () => void;
  updateProfile: (patch: Partial<Profile>) => void;
  acceptTerms: () => void;
  createPost: (input: {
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
    validation_what_to_test?: string | null;
    validation_where_fails?: string | null;
    validation_expected_return?: string | null;
    is_growth_contribution?: boolean;
    dynamic_kind?: import("@/lib/types").DynamicKind;
    available_now?: boolean;
    estimated_hours?: number | null;
    urgent_window?: boolean;
    urgent_window_hours?: number | null;
    reverse_auction?: boolean;
    valor_referencia_brl?: number | null;
  }) => { ok: boolean; error?: string; draft?: boolean };
  proposeConnection: (input: {
    post: Post;
    message: string;
    scope_summary: string;
    testacoins_amount?: number;
    estimated_hours?: number | null;
  }) => { ok: boolean; error?: string };
  updateConnectionStatus: (
    id: string,
    status: ConnectionStatus,
    agreed_contact?: string
  ) => { ok: boolean; error?: string };
  createReview: (input: {
    connection_id: string;
    reviewee_id: string;
    rating: number;
    comment: string;
    had_voluntary_gratification: boolean;
    interest_in_job_or_partnership: boolean;
  }) => { ok: boolean; error?: string };
  updateOwnPost: (
    postId: string,
    patch: Partial<Pick<Post, "title" | "description" | "is_active" | "available_now" | "category" | "tags">>
  ) => { ok: boolean; error?: string };
  fileReport: (input: {
    target_type: ReportTargetType;
    target_id: string;
    reason: string;
  }) => { ok: boolean; error?: string };
  adminAction: (action: AdminAction) => { ok: boolean; error?: string };
  /** RPC direta no Supabase (garantia de entrega, renovação, fundo…), seguida de recarga. */
  callRpc: (
    fn: string,
    args: Record<string, unknown>,
    notifyConnectionId?: string
  ) => Promise<{ ok: boolean; error?: string; data?: unknown }>;
  refresh: () => Promise<void>;
  joinWaitlist: (input: {
    nome: string;
    contato: string;
    tipo_interesse: string;
    area_ou_talento: string;
    cidade_estado: string;
  }) => Promise<{ ok: boolean; error?: string }>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [mode, setMode] = useState<"local" | "supabase">("local");
  const [state, setState] = useState<AppDataState>(createInitialLocalState());
  const [syncError, setSyncError] = useState<string | null>(null);
  const modeRef = useRef<"local" | "supabase">("local");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      let loaded: AppDataState;
      try {
        loaded = await loadAppState();
      } catch (e) {
        if (cancelled) return;
        // Sem fallback silencioso para a demo: mostra vazio + erro, mantendo o modo resolvido.
        setState({ ...createInitialLocalState(), sessionUserId: null, profiles: [], posts: [], connections: [], reviews: [], testacoinLedger: [] });
        setSyncError(e instanceof Error ? e.message : "Falha ao carregar do Supabase.");
        setMode(getResolvedMode());
        modeRef.current = getResolvedMode();
        setReady(true);
        return;
      }
      if (cancelled) return;
      setState({
        ...loaded,
        testacoinLedger: loaded.testacoinLedger || [],
        reports: loaded.reports || [],
        auditLog: loaded.auditLog || [],
        adminReauthUntil: loaded.adminReauthUntil ?? null,
      });
      setMode(getResolvedMode());
      modeRef.current = getResolvedMode();
      setReady(true);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!ready || mode !== "supabase") return;
    return onAuthChange((event, session) => {
      if (event === "SIGNED_OUT") {
        setState((s) => ({ ...s, sessionUserId: null, adminReauthUntil: null }));
        return;
      }
      if (!session || (event !== "INITIAL_SESSION" && event !== "SIGNED_IN")) return;
      const userId = session.user.id;
      // Recarrega com o JWT do usuário para o RLS enxergar o próprio perfil.
      void loadAppState()
        .then((loaded) =>
          setState((s) => ({
            ...s,
            ...loaded,
            sessionUserId: userId,
            adminReauthUntil: s.sessionUserId === userId ? s.adminReauthUntil : null,
          }))
        )
        .catch(() => setState((s) => ({ ...s, sessionUserId: userId })));
    });
  }, [ready, mode]);

  useEffect(() => {
    if (!ready) return;
    void persistAppState(state);
  }, [state, ready]);

  /** Recarrega do Supabase mantendo a sessão local (ids reais, saldo e ledger pós-trigger). */
  const refreshFromRemote = useCallback(async () => {
    try {
      const loaded = await loadAppState();
      setState((s) => ({
        ...loaded,
        sessionUserId: s.sessionUserId,
        adminReauthUntil: s.adminReauthUntil,
        testacoinLedger: loaded.testacoinLedger || [],
        reports: loaded.reports || [],
        auditLog: loaded.auditLog || [],
      }));
    } catch (e) {
      setSyncError(e instanceof Error ? e.message : "Falha ao recarregar do Supabase.");
    }
  }, []);

  /** Avisa por e-mail a outra parte (o servidor relê o estado; falha aqui não afeta a ação). */
  const notify = useCallback((body: { kind: "connection"; connectionId: string } | { kind: "verification"; profileId: string }) => {
    void fetch("/api/notificar", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }).catch(() => {});
  }, []);

  /** Aplica a escrita no Supabase após o update otimista; em erro, a recarga desfaz o otimista. */
  const pushRemote = useCallback(
    (op: RemoteOp | null) => {
      if (!op || modeRef.current !== "supabase") return;
      void (async () => {
        let error: string | null = null;
        try {
          const client = getBrowserClient();
          if (!client) throw new Error("Supabase não configurado.");
          const res = await runRemoteOp(client, op);
          if (!res.ok) error = res.error;
          else if (op.kind === "insert_connection" && res.id) notify({ kind: "connection", connectionId: res.id });
          else if (op.kind === "transition_connection") notify({ kind: "connection", connectionId: op.id });
          else if (op.kind === "admin" && op.action.type === "set_verification") {
            notify({ kind: "verification", profileId: op.action.targetId });
          }
        } catch (e) {
          error = e instanceof Error ? e.message : "Falha ao salvar no Supabase.";
        }
        setSyncError(error);
        await refreshFromRemote();
      })();
    },
    [refreshFromRemote, notify]
  );

  const callRpc = useCallback(
    async (fn: string, args: Record<string, unknown>, notifyConnectionId?: string) => {
      const client = getBrowserClient();
      if (modeRef.current !== "supabase" || !client) return { ok: false, error: "Disponível só com a conta conectada." };
      const { data, error } = await client.rpc(fn, args);
      if (error) return { ok: false, error: error.message.replace(/^[A-Z_]+: /, "") };
      if (notifyConnectionId) notify({ kind: "connection", connectionId: notifyConnectionId });
      await refreshFromRemote();
      return { ok: true, data };
    },
    [refreshFromRemote, notify]
  );

  const clearSyncError = useCallback(() => setSyncError(null), []);

  const me = useMemo(
    () => state.profiles.find((p) => p.id === state.sessionUserId) || null,
    [state.profiles, state.sessionUserId]
  );

  const posts = useMemo(
    () => enrichSeedPosts(state.posts, state.profiles),
    [state.posts, state.profiles]
  );

  const connections = useMemo(
    () => enrichSeedConnections(state.connections, state.posts, state.profiles),
    [state.connections, state.posts, state.profiles]
  );

  const reviews = useMemo(
    () =>
      state.reviews.map((r) => ({
        ...r,
        reviewer: state.profiles.find((p) => p.id === r.reviewer_id),
      })),
    [state.reviews, state.profiles]
  );

  const testacoinLedger = useMemo(
    () => state.testacoinLedger || [],
    [state.testacoinLedger]
  );
  const myLedger = useMemo(() => {
    if (!me) return [];
    return testacoinLedger
      .filter((e) => e.profile_id === me.id)
      .sort((a, b) => (a.created_at < b.created_at ? 1 : -1));
  }, [testacoinLedger, me]);

  const signInLocal = useCallback((kind?: "member" | "admin") => {
    setState((s) => ({
      ...s,
      sessionUserId: kind === "admin" ? ADMIN_USER_ID : LOCAL_USER_ID,
      adminReauthUntil: null,
    }));
  }, []);

  const signIn = useCallback(
    (email: string, password: string) => signInWithEmail(email, password),
    []
  );

  const signUp = useCallback(
    (input: { email: string; password: string; fullName: string; phone: string }) => signUpWithEmail(input),
    []
  );

  const signOut = useCallback(() => {
    setState((s) => ({ ...s, sessionUserId: null, adminReauthUntil: null }));
    if (mode === "supabase") void signOutRemote();
  }, [mode]);

  const confirmAdminReauth = useCallback((phrase: string) => {
    let ok = false;
    let error: string | undefined;
    setState((s) => {
      const current = s.profiles.find((p) => p.id === s.sessionUserId);
      if (accountRole(current) !== "admin") {
        error = "Somente a conta de moderação confirma esta sessão.";
        return s;
      }
      if (phrase.trim().toUpperCase() !== ADMIN_REAUTH_PHRASE.toUpperCase()) {
        error = "Confirmação incorreta.";
        return s;
      }
      ok = true;
      return {
        ...s,
        adminReauthUntil: new Date(Date.now() + ADMIN_REAUTH_TTL_MS).toISOString(),
      };
    });
    return { ok, error };
  }, []);

  const updateProfile = useCallback((patch: Partial<Profile>) => {
    let op: RemoteOp | null = null;
    setState((s) => {
      const current = s.profiles.find((p) => p.id === s.sessionUserId);
      if (!current) return s;
      const safe = sanitizeOwnProfilePatch(patch, current);
      op = { kind: "update_profile", profileId: current.id, patch: safe };
      return {
        ...s,
        profiles: s.profiles.map((p) => (p.id === current.id ? { ...p, ...safe } : p)),
      };
    });
    pushRemote(op);
  }, [pushRemote]);

  /** Aceite único dos termos. No Supabase o registro é feito pelo servidor (/api/termos), com trilha de auditoria. */
  const acceptTerms = useCallback(() => {
    const now = new Date().toISOString();
    setState((s) => ({
      ...s,
      profiles: s.profiles.map((p) => (p.id === s.sessionUserId ? { ...p, terms_accepted_at: now } : p)),
    }));
    if (modeRef.current !== "supabase") return;
    void fetch("/api/termos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ version: TERMS_VERSION }),
    })
      .then(async (res) => {
        if (!res.ok) console.warn("[termos] aceite não registrado", res.status);
        await refreshFromRemote();
      })
      .catch(() => console.warn("[termos] aceite não registrado"));
  }, [refreshFromRemote]);

  const createPost = useCallback(
    (input: {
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
      validation_what_to_test?: string | null;
      validation_where_fails?: string | null;
      validation_expected_return?: string | null;
      is_growth_contribution?: boolean;
      dynamic_kind?: import("@/lib/types").DynamicKind;
      available_now?: boolean;
      estimated_hours?: number | null;
      urgent_window?: boolean;
      urgent_window_hours?: number | null;
      reverse_auction?: boolean;
      valor_referencia_brl?: number | null;
    }) => {
      let ok = false;
      let error: string | undefined;
      let draft = false;
      let op: RemoteOp | null = null;
      setState((s) => {
        if (!s.sessionUserId) {
          error = "Entre para publicar.";
          return s;
        }
        const actor = actorFromProfile(s.profiles.find((p) => p.id === s.sessionUserId));
        const gate = canPublish(actor);
        // Aguardando verificação: salva como rascunho, publicado automaticamente na aprovação.
        const asDraft =
          !gate.ok && modeRef.current === "supabase" && canSaveDraft(actor);
        if (!gate.ok && !asDraft) {
          error = gate.error;
          return s;
        }
        let next = createPostInState(s, s.sessionUserId, {
          ...input,
          testacoins_amount: input.testacoins_amount,
        });
        if (next === s) {
          error = "Não foi possível publicar.";
          return s;
        }
        if (asDraft) {
          const [first, ...rest] = next.posts;
          next = { ...next, posts: [{ ...first, is_active: false, awaiting_verification: true }, ...rest] };
          draft = true;
        }
        ok = true;
        op = { kind: "insert_post", post: next.posts[0] };
        return next;
      });
      pushRemote(op);
      return { ok, error, draft };
    },
    [pushRemote]
  );

  const proposeConnection = useCallback(
    (input: {
      post: Post;
      message: string;
      scope_summary: string;
      testacoins_amount?: number;
      estimated_hours?: number | null;
    }) => {
      if (!state.sessionUserId) return { ok: false, error: "Faça login." };
      let error: string | undefined;
      let ok = false;
      let op: RemoteOp | null = null;
      setState((s) => {
        const res = createConnectionInState(s, {
          post: input.post,
          requesterId: state.sessionUserId!,
          message: input.message,
          scope_summary: input.scope_summary,
          testacoins_amount: input.testacoins_amount,
          estimated_hours: input.estimated_hours,
        });
        if (res.error) {
          error = res.error;
          return s;
        }
        ok = true;
        if (res.connection) op = { kind: "insert_connection", connection: res.connection };
        return res.state;
      });
      pushRemote(op);
      return { ok, error };
    },
    [state.sessionUserId, pushRemote]
  );

  const updateConnectionStatus = useCallback(
    (id: string, status: ConnectionStatus, agreed_contact?: string) => {
      let ok = false;
      let error: string | undefined;
      let op: RemoteOp | null = null;
      setState((s) => {
        const uid = s.sessionUserId;
        if (!uid) {
          error = "Faça login.";
          return s;
        }
        const res = transitionConnectionInState(s, id, status, uid, agreed_contact);
        if (res.error) {
          error = res.error;
          return s;
        }
        ok = true;
        op = {
          kind: "transition_connection",
          id,
          status,
          agreed_contact: res.connection?.agreed_contact ?? null,
        };
        return res.state;
      });
      pushRemote(op);
      return { ok, error };
    },
    [pushRemote]
  );

  const createReview = useCallback(
    (input: {
      connection_id: string;
      reviewee_id: string;
      rating: number;
      comment: string;
      had_voluntary_gratification: boolean;
      interest_in_job_or_partnership: boolean;
    }) => {
      if (!state.sessionUserId) return { ok: false, error: "Faça login." };
      let error: string | undefined;
      let ok = false;
      let op: RemoteOp | null = null;
      setState((s) => {
        const res = createReviewInState(s, {
          ...input,
          reviewer_id: state.sessionUserId!,
        });
        if (res.error) {
          error = res.error;
          return s;
        }
        ok = true;
        if (res.review) op = { kind: "insert_review", review: res.review };
        return res.state;
      });
      pushRemote(op);
      return { ok, error };
    },
    [state.sessionUserId, pushRemote]
  );

  const updateOwnPost = useCallback(
    (
      postId: string,
      patch: Partial<Pick<Post, "title" | "description" | "is_active" | "available_now" | "category" | "tags">>
    ) => {
      let ok = false;
      let error: string | undefined;
      let op: RemoteOp | null = null;
      setState((s) => {
        if (!s.sessionUserId) {
          error = "Entre para continuar.";
          return s;
        }
        const res = patchOwnPostInState(s, s.sessionUserId, postId, patch);
        if (res.error) {
          error = res.error;
          return s;
        }
        ok = true;
        op = { kind: "update_post", postId, patch };
        return res.state;
      });
      pushRemote(op);
      return { ok, error };
    },
    [pushRemote]
  );

  const fileReport = useCallback(
    (input: { target_type: ReportTargetType; target_id: string; reason: string }) => {
      let ok = false;
      let error: string | undefined;
      let op: RemoteOp | null = null;
      setState((s) => {
        if (!s.sessionUserId) {
          error = "Entre para denunciar.";
          return s;
        }
        const res = fileReportInState(s, s.sessionUserId, input);
        if (res.error) {
          error = res.error;
          return s;
        }
        ok = true;
        if (res.report) op = { kind: "insert_report", report: res.report };
        return res.state;
      });
      pushRemote(op);
      return { ok, error };
    },
    [pushRemote]
  );

  const adminAction = useCallback((action: AdminAction) => {
    let ok = false;
    let error: string | undefined;
    let op: RemoteOp | null = null;
    setState((s) => {
      if (!s.sessionUserId) {
        error = "Entre para continuar.";
        return s;
      }
      const res = applyAdminAction(s, s.sessionUserId, action);
      if (res.error) {
        error = res.error;
        return s;
      }
      ok = true;
      op = { kind: "admin", action };
      return res.state;
    });
    pushRemote(op);
    return { ok, error };
  }, [pushRemote]);

  const joinWaitlist = useCallback(
    async (input: {
      nome: string;
      contato: string;
      tipo_interesse: string;
      area_ou_talento: string;
      cidade_estado: string;
    }) => submitWaitlist(input),
    []
  );

  const value: AppContextValue = {
    ready,
    mode,
    me,
    profiles: state.profiles,
    posts,
    connections,
    reviews,
    testacoinLedger,
    myLedger,
    reports: state.reports || [],
    auditLog: state.auditLog || [],
    adminReauthUntil: state.adminReauthUntil ?? null,
    isAdmin: accountRole(me) === "admin",
    syncError,
    clearSyncError,
    signInLocal,
    signIn,
    signUp,
    confirmAdminReauth,
    signOut,
    updateProfile,
    acceptTerms,
    createPost,
    proposeConnection,
    updateConnectionStatus,
    createReview,
    updateOwnPost,
    fileReport,
    adminAction,
    callRpc,
    refresh: refreshFromRemote,
    joinWaitlist,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}
