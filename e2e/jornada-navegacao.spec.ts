import { expect, test } from "@playwright/test";
import { resetClientState, signInLocal, waitForAppReady } from "./helpers";

const SCREENS = [
  { href: "/", heading: /Seu talento é insubstituível/i },
  { href: "/explorar", heading: /Oportunidades abertas/i },
  { href: "/publicar", heading: /Cadastrar oportunidade/i },
  { href: "/trocas", heading: /Minhas trocas/i },
  { href: "/carteira", heading: /Perfil & Carteira|Entre para ver seu saldo|Carteira de TestaCoins/i },
] as const;

test.describe("Navegação das 5 telas do protótipo", () => {
  test("header desktop cobre as 5 rotas com rótulos do protótipo", async ({ page }) => {
    await resetClientState(page);
    await signInLocal(page);

    const nav = page.getByRole("navigation", { name: /Navegação das 5 telas/i });
    await expect(nav.getByRole("link", { name: /^Vitrine$/i })).toHaveAttribute("href", "/");
    await expect(nav.getByRole("link", { name: /^Explorar$/i })).toHaveAttribute(
      "href",
      "/explorar"
    );
    await expect(nav.getByRole("link", { name: /\+ Publicar/i })).toHaveAttribute(
      "href",
      "/publicar"
    );
    await expect(nav.getByRole("link", { name: /^Trocas$/i })).toHaveAttribute(
      "href",
      "/trocas"
    );
    await expect(nav.getByRole("link", { name: /Perfil & Carteira/i })).toHaveAttribute(
      "href",
      "/carteira"
    );
  });

  test("endereço antigo /conexoes leva para Minhas trocas", async ({ page }) => {
    await page.goto("/conexoes", { waitUntil: "domcontentloaded" });
    await expect(page).toHaveURL(/\/trocas$/);
  });

  test("visita as 5 telas e preserva lista_espera na Vitrine", async ({ page }) => {
    test.setTimeout(120_000);
    await resetClientState(page);
    await signInLocal(page);

    for (const screen of SCREENS) {
      await page.goto(screen.href, { waitUntil: "domcontentloaded" });
      await waitForAppReady(page);
      await expect(page.getByRole("heading", { name: screen.heading }).first()).toBeVisible();
    }

    // Volta à Vitrine e valida Lista VIP / lista_espera intacta
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await waitForAppReady(page);
    await page.locator("#cadastro").scrollIntoViewIfNeeded();
    await page.getByLabel(/nome completo/i).fill("Navegação VIP");
    await page.getByLabel(/WhatsApp ou E-mail/i).fill("nav@metesta.test");
    await page.getByLabel(/talento você oferece/i).fill("Quero entrar na lista");
    await page.getByLabel(/Cidade \/ Estado/i).fill("Curitiba - PR");
    await page.getByRole("button", { name: /Garantir meu Acesso Antecipado/i }).click();
    await expect(page.getByText(/Você entrou na Lista VIP/i)).toBeVisible({ timeout: 15_000 });

    const stored = await page.evaluate(() =>
      JSON.parse(localStorage.getItem("metesta-waitlist-local") || "[]")
    );
    expect(stored[0].nome).toBe("Navegação VIP");
  });

  test("carteira exibe saldo TC após conclusão com liquidação", async ({ page }) => {
    test.setTimeout(120_000);
    await resetClientState(page);
    await signInLocal(page);

    await page.goto("/trocas", { waitUntil: "domcontentloaded" });
    await waitForAppReady(page);
    await page.getByRole("button", { name: /^Aceitar$/i }).click();
    await page.getByRole("button", { name: /Em Andamento/i }).click();

    const marianaCard = page.getByRole("article").filter({ hasText: /artes estratégicas/i });
    await marianaCard.getByRole("button", { name: /Marcar como concluída/i }).click();

    await page.goto("/carteira", { waitUntil: "domcontentloaded" });
    await waitForAppReady(page);
    await expect(page.getByText(/Carteira de TestaCoins/i)).toBeVisible();
    await expect(page.getByText(/Saída|Entrada/i).first()).toBeVisible();
    const body = await page.locator("body").innerText();
    expect(body.toLowerCase()).not.toContain("gorjeta");
  });
});
