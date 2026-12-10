import { describe, expect, it, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import HomePage from "@/app/page";
import { WAITLIST_STORAGE_KEY } from "@/lib/constants";
import { renderWithApp, screen } from "@/test/render";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), prefetch: vi.fn() }),
  usePathname: () => "/",
}));

vi.mock("next/link", () => ({
  default: ({ children, href }: { children: React.ReactNode; href: string }) => (
    <a href={href}>{children}</a>
  ),
}));

describe("Landing Page v2.0 & lista_espera", () => {
  it("renderiza manchete, slogan e submete Lista VIP localmente", async () => {
    const user = userEvent.setup();
    renderWithApp(<HomePage />);

    expect(screen.getByRole("heading", { name: /Seu talento é insubstituível/i })).toBeInTheDocument();
    expect(screen.getAllByText(/sabe fazer/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/Lançamento 01\.01\.2027/i)).toBeInTheDocument();
    expect(await screen.findByRole("status")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Quero meu lugar no palco/i })).toHaveAttribute("href", "#cadastro");
    expect(screen.getByRole("heading", { name: /Ninguém aqui trabalha de graça/i })).toBeInTheDocument();
    expect(screen.queryByLabelText(/Atalhos de área em destaque/i)).not.toBeInTheDocument();
    expect(screen.getAllByText(/Teste Relâmpago/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/de 100 vagas/i)).toBeInTheDocument();

    await user.type(screen.getByLabelText(/nome completo/i), "Maria Visitante");
    await user.type(screen.getByLabelText(/WhatsApp ou E-mail/i), "maria@teste.com");
    await user.type(
      screen.getByLabelText(/O que você sabe fazer/i),
      "Quero validar meu app com pessoas reais"
    );
    await user.type(screen.getByLabelText(/do que você precisa/i), "Um site para meu negócio");
    await user.type(screen.getByLabelText(/Cidade \/ Estado/i), "São Paulo - SP");
    await user.click(screen.getByRole("button", { name: /Garantir meu Acesso Antecipado/i }));

    expect(await screen.findByText(/você está na Lista VIP/i)).toBeInTheDocument();

    const saved = JSON.parse(localStorage.getItem(WAITLIST_STORAGE_KEY) || "[]");
    expect(saved[0].nome).toBe("Maria Visitante");
    expect(saved[0].contato).toBe("maria@teste.com");
  });
});
