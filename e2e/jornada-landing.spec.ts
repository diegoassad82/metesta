import { expect, test } from "@playwright/test";
import { resetClientState, waitForAppReady } from "./helpers";

test.describe("Jornada de Visitante / Lista VIP", () => {
  test("landing com manchete e envio da lista de espera (mock local)", async ({ page }) => {
    await resetClientState(page);
    await page.goto("/", { waitUntil: "domcontentloaded" });
    await waitForAppReady(page);

    await expect(page.getByRole("heading", { name: /Seu talento é insubstituível/i })).toBeVisible();
    await expect(page.getByText(/sabe fazer/i).first()).toBeVisible();
    await expect(page.getByText(/Aqui você faz o seu talento brilhar/i).first()).toBeVisible();

    await page.locator("#cadastro").scrollIntoViewIfNeeded();
    await page.getByLabel(/nome completo/i).fill("Visitante E2E");
    await page.getByLabel(/WhatsApp ou E-mail/i).fill("e2e@metesta.test");
    await page
      .getByLabel(/talento você oferece/i)
      .fill("Quero testar meu MVP com pessoas reais");
    await page.getByLabel(/Cidade \/ Estado/i).fill("Vancouver - BC");
    await page.getByRole("button", { name: /Garantir meu Acesso Antecipado/i }).click();

    await expect(page.getByText(/Você entrou na Lista VIP/i)).toBeVisible({ timeout: 15_000 });

    const stored = await page.evaluate(() =>
      JSON.parse(localStorage.getItem("metesta-waitlist-local") || "[]")
    );
    expect(stored[0].nome).toBe("Visitante E2E");
  });
});
