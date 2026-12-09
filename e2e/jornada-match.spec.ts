import { expect, test } from "@playwright/test";
import { resetClientState, signInLocal, waitForAppReady } from "./helpers";

test.describe("Jornada de Match", () => {
  test("criar Busca → ver match com Oferta → propor troca", async ({ page }) => {
    test.setTimeout(120_000);
    await resetClientState(page);
    await signInLocal(page);

    await page.goto("/publicar", { waitUntil: "domcontentloaded" });
    await waitForAppReady(page);
    await page.getByText(/O que eu procuro/i).click();
    await page.getByLabel(/^Título/i).fill("Busco validação humana de agente de IA");
    await page.getByLabel(/Área \/ categoria/i).fill("Validação de IA");
    await page.getByRole("button", { name: "Validação de IA" }).click();
    await page.getByRole("button", { name: "Teste de MVP" }).click();
    await page
      .getByLabel(/Descrição objetiva/i)
      .fill("Preciso de pessoas reais testando meu fluxo de agente sem dados sensíveis.");
    await page.getByRole("checkbox").check();
    await Promise.all([
      page.waitForURL(/\/explorar/, { timeout: 20_000 }),
      page.getByRole("button", { name: /Publicar no palco/i }).click(),
    ]);
    await waitForAppReady(page);

    await page.getByRole("button", { name: /Matches Sugeridos/i }).click();
    await expect(page.getByText(/Compatibilidade \d+%/i).first()).toBeVisible();

    const propose = page.getByRole("button", { name: /Propor Troca \/ Conectar/i }).first();
    await propose.click();
    await page.getByLabel(/Mensagem inicial/i).fill("Posso ajudar validando o fluxo com repertório real.");
    await page.getByLabel(/Resumo de escopo/i).fill("1 sessão remota + feedback escrito");
    const dialog = page.getByRole("dialog");
    await dialog.locator('input[name="terms"]').check();
    await dialog.getByRole("button", { name: /Propor Troca \/ Conectar/i }).click();
    await expect(page.getByText(/Interesse enviado/i)).toBeVisible();
  });
});
