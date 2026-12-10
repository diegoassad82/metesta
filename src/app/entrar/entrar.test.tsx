import { beforeEach, describe, expect, it, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import { render, screen, waitFor } from "@testing-library/react";
import EntrarPage from "@/app/entrar/page";

const push = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push, replace: vi.fn(), prefetch: vi.fn() }),
}));
vi.mock("next/link", () => ({
  default: ({ children, href }: { children: React.ReactNode; href: string }) => (
    <a href={href}>{children}</a>
  ),
}));

const app = {
  me: null as null | { full_name: string; terms_accepted_at: string | null },
  mode: "supabase" as "local" | "supabase",
  ready: true,
  signInLocal: vi.fn(),
  signIn: vi.fn(),
  signUp: vi.fn(),
  acceptTerms: vi.fn(),
};
vi.mock("@/lib/app-store", () => ({ useApp: () => app }));

describe("Entrar", () => {
  beforeEach(() => {
    push.mockReset();
    app.me = null;
    app.mode = "supabase";
    app.signInLocal = vi.fn();
    app.signIn = vi.fn().mockResolvedValue({ ok: true });
    app.signUp = vi.fn().mockResolvedValue({ ok: true, needsConfirmation: true });
    app.acceptTerms = vi.fn();
  });

  it("com Supabase, entra com e-mail e senha e exige termos", async () => {
    const user = userEvent.setup();
    render(<EntrarPage />);
    await user.type(screen.getByLabelText(/E-mail/i), "a@b.com");
    await user.type(screen.getByLabelText(/Senha/i), "segredo1");
    await user.click(screen.getByRole("button", { name: /^Entrar$/ }));
    expect(await screen.findByText(/Aceite os termos/i)).toBeInTheDocument();
    expect(app.signIn).not.toHaveBeenCalled();

    await user.click(screen.getByRole("checkbox"));
    await user.click(screen.getByRole("button", { name: /^Entrar$/ }));
    await waitFor(() => expect(app.signIn).toHaveBeenCalledWith("a@b.com", "segredo1"));
    expect(app.signInLocal).not.toHaveBeenCalled();
    expect(screen.queryByText(/modo demonstração/i, { selector: "button" })).toBeNull();
  });

  it("mostra erro do Supabase", async () => {
    app.signIn = vi.fn().mockResolvedValue({ ok: false, error: "E-mail ou senha incorretos." });
    const user = userEvent.setup();
    render(<EntrarPage />);
    await user.type(screen.getByLabelText(/E-mail/i), "a@b.com");
    await user.type(screen.getByLabelText(/Senha/i), "errada1");
    await user.click(screen.getByRole("checkbox"));
    await user.click(screen.getByRole("button", { name: /^Entrar$/ }));
    expect(await screen.findByText(/E-mail ou senha incorretos/i)).toBeInTheDocument();
    expect(push).not.toHaveBeenCalled();
  });

  it("cria conta e avisa sobre confirmação por e-mail", async () => {
    const user = userEvent.setup();
    render(<EntrarPage />);
    await user.click(screen.getByRole("tab", { name: /Criar conta/i }));
    await user.type(screen.getByLabelText(/Nome/i), "Ana");
    await user.type(screen.getByLabelText(/Celular/i), "11987654321");
    await user.type(screen.getByLabelText(/E-mail/i), "ana@b.com");
    await user.type(screen.getByLabelText(/Senha/i), "segredo1");
    await user.click(screen.getByRole("checkbox"));
    await user.click(screen.getByRole("button", { name: /^Criar conta$/ }));
    await waitFor(() =>
      expect(app.signUp).toHaveBeenCalledWith({
        email: "ana@b.com",
        password: "segredo1",
        fullName: "Ana",
        phone: "(11) 98765-4321",
      })
    );
    expect(await screen.findByText(/link de ativação/i)).toBeInTheDocument();
  });

  it("recusa celular inválido no cadastro", async () => {
    const user = userEvent.setup();
    render(<EntrarPage />);
    await user.click(screen.getByRole("tab", { name: /Criar conta/i }));
    await user.type(screen.getByLabelText(/Nome/i), "Ana");
    await user.type(screen.getByLabelText(/Celular/i), "1134567890");
    await user.type(screen.getByLabelText(/E-mail/i), "ana@b.com");
    await user.type(screen.getByLabelText(/Senha/i), "segredo1");
    await user.click(screen.getByRole("checkbox"));
    await user.click(screen.getByRole("button", { name: /^Criar conta$/ }));
    expect(await screen.findByText(/celular válido/i)).toBeInTheDocument();
    expect(app.signUp).not.toHaveBeenCalled();
  });

  it("no modo local mantém o login de demonstração", async () => {
    app.mode = "local";
    const user = userEvent.setup();
    render(<EntrarPage />);
    expect(screen.queryByLabelText(/E-mail/i)).toBeNull();
    await user.click(screen.getByRole("checkbox"));
    await user.click(screen.getByRole("button", { name: /Continuar neste dispositivo/i }));
    expect(app.signInLocal).toHaveBeenCalled();
    expect(push).toHaveBeenCalledWith("/explorar");
  });

  it("em produção sem Supabase não oferece login demo", () => {
    vi.stubEnv("NEXT_PUBLIC_VERCEL_ENV", "production");
    app.mode = "local";
    render(<EntrarPage />);
    expect(screen.getByText(/Login indisponível/i)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Continuar neste dispositivo/i })).toBeNull();
    expect(screen.queryByText(/moderação/i)).toBeNull();
    vi.unstubAllEnvs();
  });
});
