import "@testing-library/jest-dom/vitest";
import { afterEach, beforeEach, vi } from "vitest";
import { LOCAL_STORAGE_KEY, WAITLIST_STORAGE_KEY } from "@/lib/constants";
import { resetRepositoryCache } from "@/lib/repositories";

const memory = new Map<string, string>();

beforeEach(() => {
  memory.clear();
  resetRepositoryCache();
  vi.stubGlobal("localStorage", {
    getItem: (k: string) => memory.get(k) ?? null,
    setItem: (k: string, v: string) => {
      memory.set(k, String(v));
    },
    removeItem: (k: string) => {
      memory.delete(k);
    },
    clear: () => memory.clear(),
    key: (i: number) => [...memory.keys()][i] ?? null,
    get length() {
      return memory.size;
    },
  });
  localStorage.removeItem(LOCAL_STORAGE_KEY);
  localStorage.removeItem(WAITLIST_STORAGE_KEY);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});
