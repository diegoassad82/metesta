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

  it("publica com tags + roteiro de 3 pontos", async () => {
    const user = userEvent.setup();
    renderWithApp(<PublicarPage />);
    await screen.findByText(/Cadastrar oportunidade/i);
    expect(screen.getByText(/Roteiro de Validação em 3 Pontos/i)).toBeInTheDocument();
    expect(screen.queryByLabelText(/Sugestões rápidas/i)).not.toBeInTheDocument();
    expect(screen.getByText(/Descreva o escopo/i)).toBeInTheDocument();

    await user.click(screen.getByText(/O que eu procuro/i));
    await user.type(screen.getByLabelText(/^Título/i), "Busco validação de fluxo de IA");
    await user.type(
      screen.getByLabelText(/Descrição objetiva/i),
      "Preciso de pessoas reais testando o agente sem dados sensíveis."
    );
    await user.type(screen.getByLabelText(/O que testar/i), "Fluxo do agente até o CTA");
    await user.type(screen.getByLabelText(/Onde costuma falhar/i), "Perda de contexto no 3º turno");
    await user.type(
      screen.getByLabelText(/Retorno esperado/i),
      "Lista de falhas + exemplos de prompts"
    );

    const tagInput = screen.getByLabelText(/Tags e áreas/i);
    await user.type(tagInput, "Validação de Ideias");
    await user.keyboard("{Enter}");
    await user.type(tagInput, "Agentes de IA");
    await user.keyboard("{Enter}");

    await user.click(screen.getByText(/^Teste de Ideia$/i));

    await user.click(screen.getByRole("button", { name: /Publicar no palco/i }));

    await waitFor(() => expect(push).toHaveBeenCalledWith("/explorar"));

    const stored = JSON.parse(localStorage.getItem(LOCAL_STORAGE_KEY) || "{}");
    const created = stored.posts.find((p: { title: string }) =>
      p.title.includes("validação de fluxo de IA")
    );
    expect(created.tags).toEqual(expect.arrayContaining(["Validação de Ideias", "Agentes de IA"]));
    expect(created.dynamic_kind).toBe("relampago");
    expect(created.validation_what_to_test).toMatch(/Fluxo do agente/i);
    expect(created.validation_where_fails).toMatch(/contexto/i);
    expect(created.validation_expected_return).toMatch(/falhas/i);
  }, 15000);

  it("não repete o aviso de termos para quem já aceitou", async () => {
    const state = createInitialLocalState();
    state.sessionUserId = LOCAL_USER_ID;
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(state));
    renderWithApp(<PublicarPage />);
    expect(await screen.findByText(/Você aceitou os termos em/i)).toBeInTheDocument();
    expect(screen.queryByRole("checkbox", { name: /Confirmo publicação voluntária/i })).not.toBeInTheDocument();
  });
});
