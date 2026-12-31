import { test, expect } from "../playwright-fixture";
import { enterDemoMode, loginOrDemo } from "./helpers/auth";

/**
 * Smoke test da página de Monitoramento (/monitoring).
 *
 * O modo demonstração não tem dados de monitoramento: a página devolve o
 * `DemoNotice` (mesmo contrato das outras telas sem dado de exemplo), então o
 * teste de navegação por abas só roda com credenciais reais
 * (`E2E_TEST_EMAIL` / `E2E_TEST_PASSWORD`).
 */
test.describe("Monitoramento — demonstração", () => {
  test("explica a ausência de dados em vez de mostrar tela vazia", async ({ page }) => {
    await enterDemoMode(page);
    await page.goto("/monitoring");

    await expect(
      page.getByRole("heading", {
        name: "Monitoramento de Automações não está disponível na demonstração",
      }),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: "Entrar na minha conta" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Voltar ao painel" })).toBeVisible();
  });
});

test.describe("Monitoramento — navegação", () => {
  test.skip(
    !process.env.E2E_TEST_EMAIL || !process.env.E2E_TEST_PASSWORD,
    "navegação por abas exige sessão real (E2E_TEST_EMAIL/E2E_TEST_PASSWORD)",
  );

  test.beforeEach(async ({ page }) => {
    await loginOrDemo(page);
  });

  test("carrega a página com o título e as abas de monitoramento", async ({ page }) => {
    await page.goto("/monitoring");
    await expect(page.getByRole("heading", { name: "Monitoramento de Automações" })).toBeVisible();

    const tabs = page.getByRole("tab");
    await expect(tabs.first()).toBeVisible();
    expect(await tabs.count()).toBeGreaterThan(1);
  });

  test("troca de aba atualiza o conteúdo exibido", async ({ page }) => {
    await page.goto("/monitoring");

    const disjuntoresTab = page.getByRole("tab", { name: "Disjuntores" });
    await expect(disjuntoresTab).toBeVisible();
    await disjuntoresTab.click();
    await expect(disjuntoresTab).toHaveAttribute("data-state", "active");
  });
});
