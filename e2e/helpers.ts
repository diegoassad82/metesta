import type { Page } from "@playwright/test";

async function waitForAppReady(page: Page) {
  await page.waitForLoadState("networkidle");
  await page.waitForFunction(() => {
    const w = window as unknown as { __next_f?: unknown };
    return Boolean(w.__next_f) || Boolean(document.querySelector("next-route-announcer"));
  });
  // dá tempo da hidratação React anexar handlers
  await page.waitForTimeout(400);
}

/** Limpa storage e entra como usuário local com termos aceitos */
export async function signInLocal(page: Page) {
  await page.goto("/entrar", { waitUntil: "domcontentloaded" });
  await waitForAppReady(page);
  await page.getByText(/Backend local ativo|Supabase detectado/i).waitFor();
  await page.locator('input[name="terms"]').check();
  await Promise.all([
    page.waitForURL(/\/explorar/, { timeout: 20_000 }),
    page.getByRole("button", { name: /Continuar neste dispositivo/i }).click(),
  ]);
  await waitForAppReady(page);
  await page.getByText(/Oportunidades abertas/i).waitFor();
}

export async function resetClientState(page: Page) {
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await waitForAppReady(page);
  await page.evaluate(() => localStorage.clear());
  await page.reload({ waitUntil: "domcontentloaded" });
  await waitForAppReady(page);
}

export { waitForAppReady };
