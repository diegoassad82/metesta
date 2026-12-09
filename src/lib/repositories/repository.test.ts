import { afterEach, describe, expect, it, vi } from "vitest";
import { LOCAL_STORAGE_KEY, WAITLIST_STORAGE_KEY } from "@/lib/constants";
import { createLocalRepository } from "@/lib/repositories/local-repo";
import {
  resetRepositoryCache,
  resolveRepository,
  submitWaitlist,
} from "@/lib/repositories";
import { createInitialLocalState } from "@/lib/seed";

describe("local repository + fallback", () => {
  afterEach(() => {
    resetRepositoryCache();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("persiste estado no localStorage com Testacoins", async () => {
    const repo = createLocalRepository();
    const state = createInitialLocalState();
    state.sessionUserId = "local-user";
    await repo.save(state);
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    expect(raw).toBeTruthy();
    const loaded = await repo.load();
    expect(loaded.sessionUserId).toBe("local-user");
    expect(loaded.posts.length).toBeGreaterThan(0);
    expect(loaded.profiles[0].testacoins_balance).toBeGreaterThanOrEqual(0);
    expect(loaded.testacoinLedger.length).toBeGreaterThan(0);
    expect(JSON.stringify(loaded).toLowerCase()).not.toMatch(/gorjeta/);
  });

  it("joinWaitlist local não toca lista_espera remota", async () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    const repo = createLocalRepository();
    const res = await repo.joinWaitlist({
      nome: "Visitante",
      contato: "a@b.com",
      tipo_interesse: "ambos",
      area_ou_talento: "Design",
      cidade_estado: "SP",
    });
    expect(res.ok).toBe(true);
    expect(fetchSpy).not.toHaveBeenCalled();
    const saved = JSON.parse(localStorage.getItem(WAITLIST_STORAGE_KEY) || "[]");
    expect(saved[0].nome).toBe("Visitante");
  });

  it("cai no local quando Supabase reporta tabela inexistente", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "test-anon-key");
    resetRepositoryCache();

    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: false,
        status: 404,
        statusText: "Not Found",
        text: async () => JSON.stringify({ message: "relation posts does not exist", code: "PGRST205" }),
      }))
    );

    const repo = await resolveRepository();
    expect(repo.mode).toBe("local");
    const state = await repo.load();
    expect(state.profiles.length).toBeGreaterThanOrEqual(6);
  });

  it("submitWaitlist faz fallback local se REST falhar", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "test-anon-key");
    resetRepositoryCache();
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => ({
        ok: false,
        status: 404,
        statusText: "Not Found",
        text: async () => "not found",
      }))
    );

    const res = await submitWaitlist({
      nome: "VIP",
      contato: "vip@test.com",
      tipo_interesse: "oferecer_talento",
      area_ou_talento: "QA",
      cidade_estado: "RJ",
    });
    expect(res.ok).toBe(true);
    const saved = JSON.parse(localStorage.getItem(WAITLIST_STORAGE_KEY) || "[]");
    expect(saved.some((x: { nome: string }) => x.nome === "VIP")).toBe(true);
  });
});
