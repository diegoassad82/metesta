import { beforeEach, describe, expect, it, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import { TermsGate } from "@/components/TermsGate";
import { LOCAL_STORAGE_KEY } from "@/lib/constants";
import { createInitialLocalState, LOCAL_USER_ID } from "@/lib/seed";
import { renderWithApp, screen, waitFor } from "@/test/render";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => "/explorar",
}));

vi.mock("next/link", () => ({
  default: ({ children, href }: { children: React.ReactNode; href: string }) => (
    <a href={href}>{children}</a>
  ),
}));

describe("TermsGate — aceite único", () => {
  beforeEach(() => {
    const state = createInitialLocalState();
    state.sessionUserId = LOCAL_USER_ID;
    state.profiles = state.profiles.map((p) =>
      p.id === LOCAL_USER_ID ? { ...p, terms_accepted_at: null } : p
    );
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(state));
  });

  it("pede o aceite uma vez e some depois de aceitar", async () => {
    const user = userEvent.setup();
    renderWithApp(<TermsGate />);
    const accept = await screen.findByRole("button", { name: /Aceitar e continuar/i });
    expect(accept).toBeDisabled();
    await user.click(screen.getByRole("checkbox", { name: /Li e aceito/i }));
    await user.click(accept);
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });
});
