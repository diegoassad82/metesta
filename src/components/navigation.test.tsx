import { describe, expect, it, vi } from "vitest";
import { MobileNav } from "@/components/MobileNav";
import { SiteHeader } from "@/components/SiteHeader";
import { APP_SCREENS } from "@/lib/screens";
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

describe("Navegação das 5 telas", () => {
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
