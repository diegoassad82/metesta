"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  getResolvedMode,
  loadAppState,
  persistAppState,
  submitWaitlist,
} from "@/lib/repositories";
import type { AppDataState } from "@/lib/repositories/types";
import { createInitialLocalState, enrichSeedConnections, enrichSeedPosts, LOCAL_USER_ID } from "@/lib/seed";
import type {
  Connection,
  ConnectionStatus,
  FormatType,
  Post,
  PostType,
  Profile,
  Review,
} from "@/lib/types";

interface AppContextValue {
  ready: boolean;
  mode: "local" | "supabase";
  me: Profile | null;
  profiles: Profile[];
  posts: Post[];
  connections: Connection[];
  reviews: Review[];
  signInLocal: () => void;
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
  }) => void;
  proposeConnection: (input: {
    post: Post;
    message: string;
    scope_summary: string;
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

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const loaded = await loadAppState();
      if (cancelled) return;
      setState(loaded);
      setMode(getResolvedMode());
      setReady(true);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!ready) return;
    void persistAppState(state);
  }, [state, ready]);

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

  const signInLocal = useCallback(() => {
    setState((s) => ({ ...s, sessionUserId: LOCAL_USER_ID }));
  }, []);

  const signOut = useCallback(() => {
    setState((s) => ({ ...s, sessionUserId: null }));
  }, []);

  const updateProfile = useCallback((patch: Partial<Profile>) => {
    setState((s) => ({
      ...s,
      profiles: s.profiles.map((p) =>
        p.id === s.sessionUserId ? { ...p, ...patch } : p
      ),
    }));
  }, []);

  const acceptTerms = useCallback(() => {
    updateProfile({ terms_accepted_at: new Date().toISOString() });
  }, [updateProfile]);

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
    }) => {
      if (!state.sessionUserId) return;
      const post: Post = {
        id: `post-${crypto.randomUUID()}`,
        author_id: state.sessionUserId,
        title: input.title,
        post_type: input.post_type,
        category: input.category,
        tags: input.tags,
        description: input.description,
        format: input.format,
        availability: input.availability || null,
        city: input.city || null,
        state_uf: input.state_uf || null,
        terms_accepted: true,
        is_active: true,
        created_at: new Date().toISOString(),
      };
      setState((s) => ({ ...s, posts: [post, ...s.posts] }));
    },
    [state.sessionUserId]
  );

  const proposeConnection = useCallback(
    (input: { post: Post; message: string; scope_summary: string }) => {
      if (!state.sessionUserId) return { ok: false, error: "Faça login." };
      if (input.post.author_id === state.sessionUserId) {
        return { ok: false, error: "Você não pode conectar no próprio post." };
      }
      const exists = state.connections.some(
        (c) =>
          c.post_id === input.post.id && c.requester_id === state.sessionUserId
      );
      if (exists) return { ok: false, error: "Você já propôs conexão neste post." };

      const connection: Connection = {
        id: `conn-${crypto.randomUUID()}`,
        post_id: input.post.id,
        requester_id: state.sessionUserId,
        owner_id: input.post.author_id,
        status: "pendente",
        message: input.message,
        scope_summary: input.scope_summary,
        agreed_contact: null,
        terms_accepted: true,
        created_at: new Date().toISOString(),
        accepted_at: null,
        completed_at: null,
      };
      setState((s) => ({ ...s, connections: [connection, ...s.connections] }));
      return { ok: true };
    },
    [state.sessionUserId, state.connections]
  );

  const updateConnectionStatus = useCallback(
    (id: string, status: ConnectionStatus, agreed_contact?: string) => {
      let ok = false;
      let error: string | undefined;
      setState((s) => {
        const uid = s.sessionUserId;
        const target = s.connections.find((c) => c.id === id);
        if (!target || !uid) {
          error = "Conexão não encontrada.";
          return s;
        }

        if (status === "aceita" || status === "recusada") {
          if (uid !== target.owner_id || target.status !== "pendente") {
            error = "Somente o dono do post pode aceitar ou recusar.";
            return s;
          }
        } else if (status === "cancelada") {
          if (uid !== target.requester_id || target.status !== "pendente") {
            error = "Somente o solicitante pode cancelar.";
            return s;
          }
        } else if (status === "concluida") {
          if (
            target.status !== "aceita" ||
            (uid !== target.owner_id && uid !== target.requester_id)
          ) {
            error = "Somente as partes podem concluir uma troca aceita.";
            return s;
          }
        } else {
          error = "Transição inválida.";
          return s;
        }

        ok = true;
        const owner = s.profiles.find((p) => p.id === target.owner_id);
        const requester = s.profiles.find((p) => p.id === target.requester_id);

        return {
          ...s,
          connections: s.connections.map((c) => {
            if (c.id !== id) return c;
            const next: Connection = { ...c, status };
            if (status === "aceita") {
              next.accepted_at = new Date().toISOString();
              next.agreed_contact =
                agreed_contact ||
                [owner?.contact_channel, requester?.contact_channel]
                  .filter(Boolean)
                  .join(" · ") ||
                "Canal combinado entre as partes";
            }
            if (status === "recusada" || status === "cancelada") {
              next.agreed_contact = null;
            }
            if (status === "concluida") {
              next.completed_at = new Date().toISOString();
            }
            return next;
          }),
        };
      });
      return { ok, error };
    },
    []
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
      const dup = state.reviews.some(
        (r) =>
          r.connection_id === input.connection_id &&
          r.reviewer_id === state.sessionUserId
      );
      if (dup) return { ok: false, error: "Você já avaliou esta troca." };

      const review: Review = {
        id: `rev-${crypto.randomUUID()}`,
        connection_id: input.connection_id,
        reviewer_id: state.sessionUserId,
        reviewee_id: input.reviewee_id,
        rating: input.rating,
        comment: input.comment,
        had_voluntary_gratification: input.had_voluntary_gratification,
        interest_in_job_or_partnership: input.interest_in_job_or_partnership,
        created_at: new Date().toISOString(),
      };

      setState((s) => {
        const reviews = [review, ...s.reviews];
        const mine = reviews.filter((r) => r.reviewee_id === input.reviewee_id);
        const avg =
          mine.reduce((acc, r) => acc + r.rating, 0) / Math.max(mine.length, 1);
        return {
          ...s,
          reviews,
          profiles: s.profiles.map((p) =>
            p.id === input.reviewee_id
              ? {
                  ...p,
                  reputation_avg: Math.round(avg * 100) / 100,
                  reputation_count: mine.length,
                }
              : p
          ),
        };
      });
      return { ok: true };
    },
    [state.sessionUserId, state.reviews]
  );

  const joinWaitlist = useCallback(async (input: {
    nome: string;
    contato: string;
    tipo_interesse: string;
    area_ou_talento: string;
    cidade_estado: string;
  }) => submitWaitlist(input), []);

  const value: AppContextValue = {
    ready,
    mode,
    me,
    profiles: state.profiles,
    posts,
    connections,
    reviews,
    signInLocal,
    signOut,
    updateProfile,
    acceptTerms,
    createPost,
    proposeConnection,
    updateConnectionStatus,
    createReview,
    joinWaitlist,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}
