import { beforeEach, describe, expect, it, vi } from "vitest";
import { MobileNav } from "@/components/MobileNav";
import { SiteHeader } from "@/components/SiteHeader";
import { LOCAL_STORAGE_KEY } from "@/lib/constants";
import { APP_SCREENS } from "@/lib/screens";
import { createInitialLocalState, LOCAL_USER_ID } from "@/lib/seed";
import { renderWithApp, screen, waitFor } from "@/test/render";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => "/explorar",
}));

vi.mock("next/link", () => ({
  default: ({
    children,
    href,
    ...rest
  }: {
    children: React.ReactNode;
    href: string;
    [key: string]: unknown;
  }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

describe("Navegação para visitante", () => {
  beforeEach(() => localStorage.clear());

  it("SiteHeader e MobileNav escondem as telas internas", async () => {
    renderWithApp(
      <>
        <SiteHeader />
        <MobileNav />
      </>
    );
    expect(await screen.findByRole("link", { name: /Lista VIP/i })).toBeInTheDocument();
    expect(screen.queryByRole("navigation", { name: /Navegação das 5 telas/i })).toBeNull();
    expect(screen.queryByRole("navigation", { name: /Navegação móvel das 5 telas/i })).toBeNull();
    expect(screen.queryByRole("button", { name: /^Menu$/ })).toBeNull();
  });
});

describe("Navegação das 5 telas", () => {
  beforeEach(() => {
    const state = createInitialLocalState();
    state.sessionUserId = LOCAL_USER_ID;
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(state));
  });

  it("SiteHeader lista as 5 telas do protótipo", async () => {
    renderWithApp(<SiteHeader />);
    const nav = await screen.findByRole("navigation", { name: /Navegação das 5 telas/i });
    await waitFor(() => {
      expect(nav.querySelectorAll("[data-screen]")).toHaveLength(5);
    });
    for (const s of APP_SCREENS) {
      expect(nav.querySelector(`[data-screen="${s.id}"]`)).toHaveAttribute("href", s.href);
    }
  });

  it("MobileNav lista as 5 telas com links corretos", async () => {
    renderWithApp(<MobileNav />);
    const nav = await screen.findByRole("navigation", { name: /Navegação móvel das 5 telas/i });
    expect(nav.querySelectorAll("[data-screen]")).toHaveLength(5);
    for (const s of APP_SCREENS) {
      expect(nav.querySelector(`[data-screen="${s.id}"]`)).toHaveAttribute("href", s.href);
    }
  });
});
