import { beforeEach, describe, expect, it, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import PublicarPage from "@/app/publicar/page";
import { LOCAL_STORAGE_KEY } from "@/lib/constants";
import { createInitialLocalState, LOCAL_USER_ID } from "@/lib/seed";
import { renderWithApp, screen, waitFor } from "@/test/render";

const push = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push, replace: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => "/publicar",
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("next/link", () => ({
  default: ({ children, href }: { children: React.ReactNode; href: string }) => (
    <a href={href}>{children}</a>
  ),
}));

describe("Publicar — formulário aberto", () => {
  beforeEach(() => {
    push.mockReset();
    const state = createInitialLocalState();
    state.sessionUserId = LOCAL_USER_ID;
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(state));
  });

  it("bloqueia sem termos e publica com tags livres", async () => {
    const user = userEvent.setup();
    renderWithApp(<PublicarPage />);
    await screen.findByText(/Cadastrar oportunidade/i);

    await user.click(screen.getByText(/O que eu procuro/i));
    await user.type(screen.getByLabelText(/^Título/i), "Busco validação de fluxo de IA");
    await user.type(
      screen.getByLabelText(/Descrição objetiva/i),
      "Preciso de pessoas reais testando o agente sem dados sensíveis."
    );
    await user.click(screen.getByRole("button", { name: "Validação de IA" }));
    await user.click(screen.getByRole("button", { name: "Teste de MVP" }));

    await user.click(screen.getByRole("button", { name: /Publicar no palco/i }));
    expect(await screen.findByText(/Aceite os termos/i)).toBeInTheDocument();

    await user.click(screen.getByRole("checkbox"));
    await user.click(screen.getByRole("button", { name: /Publicar no palco/i }));

    await waitFor(() => expect(push).toHaveBeenCalledWith("/explorar"));

    const stored = JSON.parse(localStorage.getItem(LOCAL_STORAGE_KEY) || "{}");
    expect(
      stored.posts.some(
        (p: { title: string; tags: string[] }) =>
          p.title.includes("validação de fluxo de IA") &&
          p.tags.includes("Validação de IA")
      )
    ).toBe(true);
  });
});
