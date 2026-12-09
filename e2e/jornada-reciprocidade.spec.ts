import { expect, test } from "@playwright/test";
import { resetClientState, signInLocal, waitForAppReady } from "./helpers";

test.describe("Reciprocidade após a 1.ª entrega", () => {
  test("bloqueia consumo de TC sem oferta ativa e libera após publicar contribuição", async ({
    page,
  }) => {
    test.setTimeout(150_000);
    await resetClientState(page);
    await signInLocal(page);

    // 1) Conclui o 1.º acordo (conn-2 aceita → concluída) — permitido sem bloqueio prévio
    await page.goto("/conexoes", { waitUntil: "domcontentloaded" });
    await waitForAppReady(page);
    await page.getByRole("button", { name: /^Aceitar$/i }).click();
    await page.getByRole("button", { name: /Em Andamento/i }).click();
    const marianaCard = page.getByRole("article").filter({ hasText: /artes estratégicas/i });
    await marianaCard.getByRole("button", { name: /Marcar como concluída/i }).click();
    await page.getByRole("button", { name: /Concluídas/i }).click();
    await expect(page.getByText(/artes estratégicas/i).first()).toBeVisible();

    // Desativa ofertas ativas do usuário local via localStorage
    await page.evaluate(() => {
      const raw = localStorage.getItem("metesta-mvp-v1-local");
      if (!raw) return;
      const state = JSON.parse(raw);
      const me = state.sessionUserId;
      state.posts = (state.posts || []).map(
        (p: { author_id: string; post_type: string; is_active: boolean }) =>
          p.author_id === me && p.post_type === "oferta"
            ? { ...p, is_active: false }
            : p
      );
      localStorage.setItem("metesta-mvp-v1-local", JSON.stringify(state));
    });
    await page.reload({ waitUntil: "domcontentloaded" });
    await waitForAppReady(page);

    // 2) Tenta novo acordo de consumo (oferta alheia) → aviso + atalho
    await page.goto("/explorar", { waitUntil: "domcontentloaded" });
    await waitForAppReady(page);
    await page.locator("select").filter({ hasText: "Ofertas" }).selectOption("oferta");
    const helena = page.getByRole("article").filter({ hasText: /Mentoria de carreira/i });
    await helena.getByRole("button", { name: /Propor Troca \/ Conectar/i }).click();

    const dialog = page.getByRole("dialog");
    await expect(dialog.getByText(/Reciprocidade após a 1\.ª entrega/i)).toBeVisible();
    await expect(dialog.getByText(/mentoria|currículo|portfólio|crescimento/i).first()).toBeVisible();
    await expect(
      dialog.getByRole("link", { name: /Cadastrar oferta \/ contribuição/i })
    ).toHaveAttribute("href", "/publicar?tipo=oferta");
    await expect(
      dialog.getByRole("button", { name: /Propor Troca \/ Conectar/i })
    ).toBeDisabled();

    // 3) Publica oferta de contribuição → bloqueio liberado
    await dialog.getByRole("link", { name: /Cadastrar oferta \/ contribuição/i }).click();
    await page.waitForURL(/\/publicar/, { timeout: 20_000 });
    await waitForAppReady(page);
    await expect(page.getByText(/contribuição ao crescimento/i).first()).toBeVisible();
    await expect(page.getByText(/O que eu ofereço/i).first()).toBeVisible();

    await page.getByLabel(/^Título/i).fill("Ofereço revisão de portfólio e orientação de carreira");
    await page
      .getByLabel(/Descrição objetiva/i)
      .fill(
        "Contribuição genuína: revisão de currículo/portfólio e feedback prático de mercado, com valor em TC."
      );
    await page.getByRole("checkbox", { name: /contribuição de crescimento/i }).check();
    await page.getByRole("checkbox", { name: /Confirmo publicação voluntária/i }).check();
    await Promise.all([
      page.waitForURL(/\/explorar/, { timeout: 20_000 }),
      page.getByRole("button", { name: /Publicar no palco/i }).click(),
    ]);
    await waitForAppReady(page);

    await page.locator("select").filter({ hasText: "Ofertas" }).selectOption("oferta");
    const helenaAgain = page.getByRole("article").filter({ hasText: /Mentoria de carreira/i });
    await helenaAgain.getByRole("button", { name: /Propor Troca \/ Conectar/i }).click();
    const dialog2 = page.getByRole("dialog");
    await expect(dialog2.getByText(/Reciprocidade após a 1\.ª entrega/i)).toHaveCount(0);
    await dialog2
      .getByLabel(/Mensagem inicial/i)
      .fill("Agora com oferta ativa, quero combinar a mentoria de carreira.");
    await dialog2.getByLabel(/Resumo de escopo/i).fill("1 sessão de pitch");
    const terms = dialog2.locator('input[name="terms"]');
    await terms.check();
    await dialog2.getByRole("button", { name: /Propor Troca \/ Conectar/i }).click();
    await expect(page.getByText(/Interesse enviado/i)).toBeVisible({ timeout: 15_000 });
  });
});
