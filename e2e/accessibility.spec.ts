import { test, expect, aguardarEstabilizacao } from "../playwright-fixture";
import { injectAxe, checkA11y } from "axe-playwright";
import { enterDemoMode, navigateToView } from "./helpers/auth";

/**
 * Auditoria de acessibilidade (WCAG 2 A/AA) via axe-core.
 *
 * Substitui playwright/accessibility.spec.ts, que estava fora do testDir
 * configurado em playwright.config.ts (nunca rodava) e assumia acesso sem
 * autenticação a conteúdo protegido — o app redireciona para /login sem
 * sessão/modo demo (ver e2e/protected-navigation.spec.ts), então os
 * seletores originais (`nav >> text=...`, `button[aria-label="Configurações"]`)
 * nunca seriam encontrados na prática.
 */
test.describe("Acessibilidade (axe-core)", () => {
  test.beforeEach(async ({ page }) => {
    await enterDemoMode(page);
  });

  test("Dashboard não tem violações WCAG 2 A/AA", async ({ page }) => {
    await aguardarEstabilizacao(page);
    await injectAxe(page);
    await checkA11y(page, undefined, {
      axeOptions: { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa"] } },
    });
  });

  // E090 / A-092: quem não usa mouse precisa abrir a ficha da empresa.
  test("Tab + Enter na primeira linha de Empresas abre o detalhe", async ({ page }) => {
    await navigateToView(page, /Empresas/);
    await expect(page.getByText("Empresas Identificadas")).toBeVisible({ timeout: 5000 });
    await aguardarEstabilizacao(page);

    const primeiraLinha = page.getByRole("button", { name: /^Abrir / }).first();
    await primeiraLinha.focus();
    await expect(primeiraLinha).toBeFocused();
    await page.keyboard.press("Enter");

    await expect(page.getByRole("dialog")).toBeVisible({ timeout: 5000 });
  });

  test("Configurações não tem violações WCAG 2 A/AA", async ({ page }) => {
    await page.getByRole("button", { name: "Configurações" }).click();
    await expect(page.getByRole("heading", { name: "Configurações" })).toBeVisible();
    await aguardarEstabilizacao(page);

    await injectAxe(page);
    await checkA11y(page, undefined, {
      axeOptions: { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa"] } },
    });
  });
});
