import { beforeEach, describe, expect, it, vi } from "vitest";
import CarteiraPage from "@/app/carteira/page";
import { LOCAL_STORAGE_KEY } from "@/lib/constants";
import { createInitialLocalState, LOCAL_USER_ID } from "@/lib/seed";
import { renderWithApp, screen } from "@/test/render";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => "/carteira",
}));

vi.mock("next/link", () => ({
  default: ({ children, href }: { children: React.ReactNode; href: string }) => (
    <a href={href}>{children}</a>
  ),
}));

describe("Perfil & Carteira", () => {
  beforeEach(() => {
    const state = createInitialLocalState();
    state.sessionUserId = LOCAL_USER_ID;
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(state));
  });

  it("mostra saldo, extrato e reputação do usuário logado", async () => {
    renderWithApp(<CarteiraPage />);
    expect(await screen.findByText(/Perfil & Carteira/i)).toBeInTheDocument();
    expect(await screen.findByRole("heading", { name: /Carteira de Testacoins/i })).toBeInTheDocument();
    expect(screen.getByText(/120 Testacoins/i)).toBeInTheDocument();
    expect(screen.getByText(/3 avaliações/i)).toBeInTheDocument();
    expect(screen.getByText(/Sem movimentações ainda/i)).toBeInTheDocument();
  });

  it("pede login quando não há sessão", async () => {
    localStorage.removeItem(LOCAL_STORAGE_KEY);
    renderWithApp(<CarteiraPage />);
    expect(await screen.findByText(/Entre para ver seu saldo/i)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /^Entrar$/i })).toHaveAttribute("href", "/entrar");
  });
});
