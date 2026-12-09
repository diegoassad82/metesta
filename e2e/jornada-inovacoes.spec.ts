import { expect, test } from "@playwright/test";
import { resetClientState, signInLocal, waitForAppReady } from "./helpers";

test.describe("Inovações de valor — roteiro, crescimento e prova", () => {
  test("publica busca com roteiro 3 pontos, filtra crescimento e gera cartão de prova", async ({
    page,
  }) => {
    test.setTimeout(150_000);
    await resetClientState(page);
    await signInLocal(page);

    // Roteiro de 3 pontos na publicação
    await page.goto("/publicar", { waitUntil: "domcontentloaded" });
    await waitForAppReady(page);
    await page.getByText(/O que eu procuro/i).click();
    await page.getByLabel(/^Título/i).fill("Busco validação humana do meu checklist de carreira");
    await page
      .getByLabel(/Descrição objetiva/i)
      .fill("Quero pessoas reais validando o fluxo do meu material de preparação.");
    await page.getByLabel(/O que testar/i).fill("Checklist completo até o envio do pitch");
    await page.getByLabel(/Onde costuma falhar/i).fill("Priorização confusa das etapas");
    await page.getByLabel(/Retorno esperado/i).fill("3 fricções + sugestões objetivas");
    await page.getByRole("checkbox", { name: /Confirmo publicação voluntária/i }).check();
    await Promise.all([
      page.waitForURL(/\/explorar/, { timeout: 20_000 }),
      page.getByRole("button", { name: /Publicar no palco/i }).click(),
    ]);
    await waitForAppReady(page);

    const published = page.getByRole("article").filter({
      hasText: /checklist de carreira/i,
    });
    await expect(published.getByText(/Roteiro de Validação/i)).toBeVisible();
    await expect(published.getByText(/O que testar/i)).toBeVisible();

    // Filtro de contribuições de crescimento
    await page.getByRole("button", { name: /Contribuições de crescimento/i }).click();
    await expect(page.getByText(/Mentoria de carreira/i).first()).toBeVisible();
    await expect(page.getByText(/Crescimento profissional/i).first()).toBeVisible();

    // Pós-troca → Cartão de Prova (usa fluxo seed: aceitar + concluir Mariana)
    await page.goto("/conexoes", { waitUntil: "domcontentloaded" });
    await waitForAppReady(page);
    await page.getByRole("button", { name: /^Aceitar$/i }).click();
    await page.getByRole("button", { name: /Em Andamento/i }).click();
    const marianaCard = page.getByRole("article").filter({ hasText: /artes estratégicas/i });
    await marianaCard.getByRole("button", { name: /Marcar como concluída/i }).click();
    await page.getByRole("button", { name: /Concluídas/i }).click();
    await page.getByRole("button", { name: /Avaliar troca/i }).first().click();

    const dialog = page.getByRole("dialog");
    await dialog.getByRole("button", { name: "5" }).click();
    await dialog.getByLabel(/Comentário/i).fill("Entrega objetiva e clara para o portfólio.");
    await dialog.getByText(/Gratificação financeira voluntária enviada/i).click();
    await dialog.getByText(/Interesse em proposta de emprego ou parceria/i).click();
    await dialog.getByRole("button", { name: /Publicar avaliação/i }).click();

    await expect(dialog.getByText(/Avaliação registrada/i)).toBeVisible();
    await expect(dialog.getByLabel(/Cartão de Prova de Execução/i)).toBeVisible();
    await expect(
      dialog.getByText("Aberto a contratação/parceria", { exact: true })
    ).toBeVisible();
    const proofText = await dialog.locator("pre").innerText();
    expect(proofText.toLowerCase()).not.toContain("gorjeta");
    expect(proofText).toMatch(/Valor acordado: \d+ TC/);
  });
});
