import { expect, test } from "@playwright/test";
import { resetClientState, signInLocal, waitForAppReady } from "./helpers";

test.describe("Jornada de Conclusão e Reputação", () => {
  test("aceitar → contato → concluir → avaliar → reputação no perfil", async ({ page }) => {
    test.setTimeout(120_000);
    await resetClientState(page);
    await signInLocal(page);

    await page.goto("/conexoes", { waitUntil: "domcontentloaded" });
    await waitForAppReady(page);
    await expect(page.getByRole("heading", { name: /Minhas Conexões/i })).toBeVisible();

    await page.getByRole("button", { name: /^Aceitar$/i }).click();
    await page.getByRole("button", { name: /Em Andamento/i }).click();
    await expect(page.getByText(/Canal de contato/i).first()).toBeVisible();

    // Conclui a troca com Mariana (oferta resgatada = débito de Testacoins do usuário local)
    const marianaCard = page.getByRole("article").filter({ hasText: /artes estratégicas/i });
    await expect(marianaCard.getByText(/Valor acordado/i)).toBeVisible();
    await marianaCard.getByRole("button", { name: /Marcar como concluída/i }).click();
    await page.getByRole("button", { name: /Concluídas/i }).click();

    await page.getByRole("button", { name: /Avaliar troca/i }).first().click();
    await page.getByRole("button", { name: "5" }).click();
    await page
      .getByLabel(/Comentário/i)
      .fill("Validação excelente. Clareza na entrega.");
    await page.getByText(/Gratificação financeira voluntária enviada/i).click();
    await page.getByText(/Interesse em proposta de emprego ou parceria/i).click();
    await page.getByRole("button", { name: /Publicar avaliação/i }).click();
    await expect(page.getByText(/Avaliação registrada/i)).toBeVisible();

    // Extrato / saldo do usuário local após débito
    await page.goto("/perfil/00000000-0000-4000-8000-000000000001", {
      waitUntil: "domcontentloaded",
    });
    await waitForAppReady(page);
    await expect(page.getByText(/Extrato de Testacoins/i)).toBeVisible();
    await expect(page.getByText(/Saída/i).first()).toBeVisible();
    const pageText = await page.locator("body").innerText();
    expect(pageText.toLowerCase()).not.toContain("gorjeta");

    // Avaliação pós-troca (gratificação voluntária ≠ Testacoins) no perfil da Mariana
    await page.goto("/perfil/00000000-0000-4000-8000-000000000002", {
      waitUntil: "domcontentloaded",
    });
    await waitForAppReady(page);
    await expect(page.getByRole("heading", { name: /Mariana Souza/i })).toBeVisible();
    await expect(page.getByText(/Validação excelente/i)).toBeVisible();
    await expect(page.getByText(/Gratificação voluntária/i)).toBeVisible();
    await expect(page.getByText(/Interesse em emprego\/parceria/i)).toBeVisible();
  });
});
