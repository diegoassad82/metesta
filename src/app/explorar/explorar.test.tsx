import { beforeEach, describe, expect, it, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import ExplorarPage from "@/app/explorar/page";
import { LOCAL_STORAGE_KEY } from "@/lib/constants";
import { createInitialLocalState, LOCAL_USER_ID } from "@/lib/seed";
import { renderWithApp, screen, waitFor, within } from "@/test/render";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => "/explorar",
  useParams: () => ({}),
}));

vi.mock("next/link", () => ({
  default: ({
    children,
    href,
    ...props
  }: {
    children: React.ReactNode;
    href: string;
  }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

describe("Explorar — feed e filtros", () => {
  beforeEach(() => {
    const state = createInitialLocalState();
    state.sessionUserId = LOCAL_USER_ID;
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(state));
  });

  it("renderiza seed e filtra por tipo/busca", async () => {
    const user = userEvent.setup();
    renderWithApp(<ExplorarPage />);

    await waitFor(() => {
      expect(screen.getByText(/Oportunidades abertas/i)).toBeInTheDocument();
    });

    expect(await screen.findAllByRole("button", { name: /Propor Troca/i })).not.toHaveLength(0);

    const type = screen.getByDisplayValue("Todos");
    await user.selectOptions(type, "oferta");
    await waitFor(() => {
      const articles = document.querySelectorAll("article");
      expect(articles.length).toBeGreaterThan(0);
      articles.forEach((a) => {
        expect(within(a as HTMLElement).getByText(/^Oferta/i)).toBeInTheDocument();
      });
    });

    await user.selectOptions(type, "todos");
    const search = screen.getByPlaceholderText(/Busca textual/i);
    await user.clear(search);
    await user.type(search, "agente");
    await waitFor(() => {
      expect(screen.getAllByText(/Agente de IA de vendas/i).length).toBeGreaterThan(0);
    });
  });

  it("aba Matches Inteligentes mostra compatibilidade %", async () => {
    const user = userEvent.setup();
    renderWithApp(<ExplorarPage />);
    await screen.findByText(/Oportunidades abertas/i);
    await user.click(screen.getByRole("button", { name: /Matches Inteligentes/i }));
    expect(await screen.findAllByText(/Compatibilidade \d+%/i)).not.toHaveLength(0);
  });

  it("filtra contribuições de crescimento e exibe roteiro de 3 pontos", async () => {
    const user = userEvent.setup();
    renderWithApp(<ExplorarPage />);
    await screen.findByText(/Oportunidades abertas/i);

    expect(screen.getAllByText(/Roteiro de Validação/i).length).toBeGreaterThan(0);
    await user.click(screen.getAllByText(/Roteiro de Validação/i)[0]);
    expect(screen.getAllByText(/O que testar/i).length).toBeGreaterThan(0);

    await user.click(screen.getByRole("button", { name: /Contribuições de crescimento/i }));
    expect(await screen.findByText(/Mentoria de carreira/i)).toBeInTheDocument();
    expect(screen.getAllByText(/Crescimento profissional/i).length).toBeGreaterThan(0);
    const feedArticles = Array.from(document.querySelectorAll("article"));
    expect(
      feedArticles.some((a) => /Mentoria de carreira/i.test(a.textContent || ""))
    ).toBe(true);
    expect(
      feedArticles.some((a) => /Agente de IA de vendas/i.test(a.textContent || ""))
    ).toBe(false);
  });

  it("atalhos equilibrados: ideias e agentes ao lado de design; ranking e relâmpago", async () => {
    const user = userEvent.setup();
    renderWithApp(<ExplorarPage />);
    await screen.findByText(/Oportunidades abertas/i);

    const shortcuts = screen.getByLabelText(/Atalhos de área/i);
    expect(within(shortcuts).getByRole("button", { name: /Validação de Ideias/i })).toBeInTheDocument();
    expect(within(shortcuts).getByRole("button", { name: /Ajuda com Agentes/i })).toBeInTheDocument();
    expect(within(shortcuts).getByRole("button", { name: /^Design$/i })).toBeInTheDocument();
    expect(screen.getByText(/Ranking de resolvedores/i)).toBeInTheDocument();

    await user.click(within(shortcuts).getByRole("button", { name: /Validação de Ideias/i }));
    expect(await screen.findByText(/Marketplace local/i)).toBeInTheDocument();
    expect(
      Array.from(document.querySelectorAll("article")).some((a) =>
        /2 artes estratégicas/i.test(a.textContent || "")
      )
    ).toBe(false);

    await user.click(within(shortcuts).getByRole("button", { name: /Validação de Ideias/i }));
    await user.selectOptions(screen.getByLabelText(/Dinâmica/i), "relampago");
    await waitFor(() => {
      expect(screen.getAllByText(/Agente de IA de vendas/i).length).toBeGreaterThan(0);
    });
    expect(screen.getAllByText(/Teste Relâmpago/i).length).toBeGreaterThan(0);
  });
});
