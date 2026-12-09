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
  DEMO_USER_ID,
  enrichConnections,
  mockConnections,
  mockPosts,
  mockProfiles,
  mockReviews,
  withAuthors,
} from "@/lib/mock-data";
import type {
  ActingType,
  Connection,
  ConnectionStatus,
  FormatType,
  Post,
  PostType,
  Profile,
  Review,
} from "@/lib/types";

const STORAGE_KEY = "metesta-demo-v1";

interface DemoState {
  sessionUserId: string | null;
  profiles: Profile[];
  posts: Post[];
  connections: Connection[];
  reviews: Review[];
}

interface DemoContextValue {
  ready: boolean;
  demo: boolean;
  me: Profile | null;
  profiles: Profile[];
  posts: Post[];
  connections: Connection[];
  reviews: Review[];
  signInDemo: () => void;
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
  ) => void;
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

const DemoContext = createContext<DemoContextValue | null>(null);

function loadState(): DemoState {
  if (typeof window === "undefined") {
    return {
      sessionUserId: null,
      profiles: mockProfiles,
      posts: mockPosts,
      connections: mockConnections,
      reviews: mockReviews,
    };
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) throw new Error("empty");
    return JSON.parse(raw) as DemoState;
  } catch {
    return {
      sessionUserId: null,
      profiles: mockProfiles,
      posts: mockPosts,
      connections: mockConnections,
      reviews: mockReviews,
    };
  }
}

export function DemoProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [state, setState] = useState<DemoState>({
    sessionUserId: null,
    profiles: mockProfiles,
    posts: mockPosts,
    connections: mockConnections,
    reviews: mockReviews,
  });

  useEffect(() => {
    setState(loadState());
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }, [state, ready]);

  const me = useMemo(
    () => state.profiles.find((p) => p.id === state.sessionUserId) || null,
    [state.profiles, state.sessionUserId]
  );

  const signInDemo = useCallback(() => {
    setState((s) => ({ ...s, sessionUserId: DEMO_USER_ID }));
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
      setState((s) => {
        const uid = s.sessionUserId;
        return {
          ...s,
          connections: s.connections.map((c) => {
            if (c.id !== id) return c;
            const owner = s.profiles.find((p) => p.id === c.owner_id);
            const requester = s.profiles.find((p) => p.id === c.requester_id);

            // Espelha as regras RLS: só o dono aceita/recusa; solicitante cancela; partes concluem
            if (status === "aceita" || status === "recusada") {
              if (uid !== c.owner_id || c.status !== "pendente") return c;
            } else if (status === "cancelada") {
              if (uid !== c.requester_id || c.status !== "pendente") return c;
            } else if (status === "concluida") {
              if (c.status !== "aceita" || (uid !== c.owner_id && uid !== c.requester_id))
                return c;
            } else {
              return c;
            }

            const next: Connection = { ...c, status };
            if (status === "aceita") {
              next.accepted_at = new Date().toISOString();
              next.agreed_contact =
                agreed_contact ||
                [owner?.contact_channel, requester?.contact_channel]
                  .filter(Boolean)
                  .join(" · ") ||
                "Contato combinado entre as partes";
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

  const joinWaitlist = useCallback(
    async (input: {
      nome: string;
      contato: string;
      tipo_interesse: string;
      area_ou_talento: string;
      cidade_estado: string;
    }) => {
      const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
      const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
      if (url && key) {
        try {
          const res = await fetch(`${url}/rest/v1/lista_espera`, {
            method: "POST",
            headers: {
              apikey: key,
              Authorization: `Bearer ${key}`,
              "Content-Type": "application/json",
              Prefer: "return=minimal",
            },
            body: JSON.stringify(input),
          });
          if (!res.ok) {
            const text = await res.text();
            return { ok: false, error: text || "Falha ao salvar na lista." };
          }
          return { ok: true };
        } catch {
          return { ok: false, error: "Não foi possível conectar ao Supabase." };
        }
      }
      // Modo demo: persiste localmente
      const prev = JSON.parse(localStorage.getItem("metesta-waitlist") || "[]");
      localStorage.setItem("metesta-waitlist", JSON.stringify([input, ...prev]));
      return { ok: true };
    },
    []
  );

  const value: DemoContextValue = {
    ready,
    demo: true,
    me,
    profiles: state.profiles,
    posts: withAuthors(state.posts),
    connections: enrichConnections(state.connections),
    reviews: state.reviews.map((r) => ({
      ...r,
      reviewer: state.profiles.find((p) => p.id === r.reviewer_id),
    })),
    signInDemo,
    signOut,
    updateProfile,
    acceptTerms,
    createPost,
    proposeConnection,
    updateConnectionStatus,
    createReview,
    joinWaitlist,
  };

  return <DemoContext.Provider value={value}>{children}</DemoContext.Provider>;
}

export function useDemo() {
  const ctx = useContext(DemoContext);
  if (!ctx) throw new Error("useDemo must be used within DemoProvider");
  return ctx;
}

export type { ActingType };
