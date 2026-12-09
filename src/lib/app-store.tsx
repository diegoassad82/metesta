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
import {
  createConnectionInState,
  createPostInState,
  createReviewInState,
  transitionConnectionInState,
} from "@/lib/repositories/local-data";
import type { AppDataState } from "@/lib/repositories/types";
import {
  createInitialLocalState,
  enrichSeedConnections,
  enrichSeedPosts,
  LOCAL_USER_ID,
} from "@/lib/seed";
import type {
  Connection,
  ConnectionStatus,
  FormatType,
  Post,
  PostType,
  Profile,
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
    testacoins_amount: number;
    validation_what_to_test?: string | null;
    validation_where_fails?: string | null;
    validation_expected_return?: string | null;
    is_growth_contribution?: boolean;
    dynamic_kind?: import("@/lib/types").DynamicKind;
    available_now?: boolean;
  }) => void;
  proposeConnection: (input: {
    post: Post;
    message: string;
    scope_summary: string;
    testacoins_amount?: number;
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
      setState({
        ...loaded,
        testacoinLedger: loaded.testacoinLedger || [],
      });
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
      testacoins_amount: number;
      validation_what_to_test?: string | null;
      validation_where_fails?: string | null;
      validation_expected_return?: string | null;
      is_growth_contribution?: boolean;
      dynamic_kind?: import("@/lib/types").DynamicKind;
      available_now?: boolean;
    }) => {
      if (!state.sessionUserId) return;
      setState((s) =>
        createPostInState(s, state.sessionUserId!, {
          ...input,
          testacoins_amount: input.testacoins_amount,
        })
      );
    },
    [state.sessionUserId]
  );

  const proposeConnection = useCallback(
    (input: {
      post: Post;
      message: string;
      scope_summary: string;
      testacoins_amount?: number;
    }) => {
      if (!state.sessionUserId) return { ok: false, error: "Faça login." };
      let error: string | undefined;
      let ok = false;
      setState((s) => {
        const res = createConnectionInState(s, {
          post: input.post,
          requesterId: state.sessionUserId!,
          message: input.message,
          scope_summary: input.scope_summary,
          testacoins_amount: input.testacoins_amount,
        });
        if (res.error) {
          error = res.error;
          return s;
        }
        ok = true;
        return res.state;
      });
      return { ok, error };
    },
    [state.sessionUserId]
  );

  const updateConnectionStatus = useCallback(
    (id: string, status: ConnectionStatus, agreed_contact?: string) => {
      let ok = false;
      let error: string | undefined;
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
        return res.state;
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
      let error: string | undefined;
      let ok = false;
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
        return res.state;
      });
      return { ok, error };
    },
    [state.sessionUserId]
  );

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
