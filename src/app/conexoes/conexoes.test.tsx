import { beforeEach, describe, expect, it, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import ConexoesPage from "@/app/conexoes/page";
import { LOCAL_STORAGE_KEY } from "@/lib/constants";
import { createInitialLocalState, LOCAL_USER_ID } from "@/lib/seed";
import { renderWithApp, screen, waitFor } from "@/test/render";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => "/conexoes",
}));

vi.mock("next/link", () => ({
  default: ({ children, href }: { children: React.ReactNode; href: string }) => (
    <a href={href}>{children}</a>
  ),
}));

describe("Conexões e pós-troca", () => {
  beforeEach(() => {
    const state = createInitialLocalState();
    state.sessionUserId = LOCAL_USER_ID;
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(state));
  });

  it("aceita recebida, libera contato, conclui e avalia", async () => {
    const user = userEvent.setup();
    renderWithApp(<ConexoesPage />);
    await screen.findByText(/Minhas Conexões/i);

    // Recebidas (seed conn-0)
    expect(await screen.findByText(/usabilidade no meu fluxo/i)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /^Aceitar$/i }));

    await user.click(screen.getByRole("button", { name: /Em Andamento/i }));
    expect((await screen.findAllByText(/Canal de contato/i)).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Valor acordado/i).length).toBeGreaterThan(0);

    const concluir = await screen.findAllByRole("button", { name: /Marcar como concluída/i });
    await user.click(concluir[0]);
    await user.click(screen.getByRole("button", { name: /Concluídas/i }));

    const avaliar = await screen.findAllByRole("button", { name: /Avaliar troca/i });
    await user.click(avaliar[0]);

    const dialog = await screen.findByText(/Avaliação pós-troca/i);
    expect(dialog).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "5" }));
    await user.type(
      screen.getByLabelText(/Comentário/i),
      "Validação clara e entrega objetiva."
    );
    await user.click(
      screen.getByText(/Gratificação financeira voluntária enviada/i)
    );
    await user.click(screen.getByText(/Interesse em proposta de emprego ou parceria/i));
    await user.click(screen.getByRole("button", { name: /Publicar avaliação/i }));

    await waitFor(() => {
      expect(screen.getByText(/Avaliação registrada/i)).toBeInTheDocument();
    });
    expect(screen.getByLabelText(/Cartão de Prova de Execução/i)).toBeInTheDocument();
    expect(screen.getAllByText(/Aberto a contratação\/parceria/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Gratificação financeira voluntária/i).length).toBeGreaterThan(0);
    expect(screen.getByRole("button", { name: /Copiar \/ compartilhar prova/i })).toBeInTheDocument();
  });

  it("mostra painéis Enviadas e Recebidas", async () => {
    const user = userEvent.setup();
    renderWithApp(<ConexoesPage />);
    await screen.findByText(/Minhas Conexões/i);
    await user.click(screen.getByRole("button", { name: /^Enviadas$/i }));
    expect(await screen.findByText(/onboarding/i)).toBeInTheDocument();
  });
});
