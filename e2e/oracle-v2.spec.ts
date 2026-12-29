import { test, expect, type Page } from "@playwright/test";
import { loginOrDemo } from "./helpers/auth";

/**
 * Oracle v2 — smoke E2E do painel, com sessão real no Supabase local.
 *
 * As edges do Oráculo são interceptadas no navegador (nenhum fornecedor é
 * chamado, nenhum crédito é gasto). Cobre:
 *  1. Painel monta e segue de pé com o preflight falhando.
 *  2. Busca sem resultado mostra o estado vazio.
 *
 * O scraping e o enriquecimento reais NÃO são cobertos aqui.
 */

const SEM_SESSAO =
  !process.env.E2E_TEST_EMAIL || !process.env.E2E_TEST_PASSWORD;

// A CSP do index.html só libera https://*.supabase.co; o Supabase local é
// http://127.0.0.1.
test.use({
  bypassCSP: /^http:\/\/(127\.0\.0\.1|localhost)[:/]/.test(
    process.env.VITE_SUPABASE_URL ?? "",
  ),
});

/** Responde a edge no navegador e devolve o contador de chamadas. */
async function simularEdge(
  page: Page,
  nome: string,
  status: number,
  corpo: unknown,
) {
  const chamadas = { total: 0 };
  await page.route(`**/functions/v1/${nome}**`, async (route) => {
    if (route.request().method() !== "OPTIONS") chamadas.total += 1;
    await route.fulfill({
      status,
      contentType: "application/json",
      headers: {
        "access-control-allow-origin": "*",
        "access-control-allow-headers": "*",
      },
      body: JSON.stringify(corpo),
    });
  });
  return chamadas;
}

async function abrirPainel(page: Page) {
  // O tour de boas-vindas do usuário novo abre por cima e engole os cliques.
  await page.addInitScript(() =>
    localStorage.setItem("lux-onboarding-done", "true"),
  );
  await loginOrDemo(page);
  await page.goto("/?view=lusha");
  await page.getByRole("tab", { name: /Oracle v2/i }).click();
  const painel = page.getByRole("tabpanel", { name: /Oracle v2/i });
  await expect(
    painel.getByText("Oracle v2 — Busca de decisores"),
  ).toBeVisible();
  return painel;
}

test.describe("Oracle v2 — smoke", () => {
  // Em modo demonstração a tela lusha só mostra o DemoNotice. No CI o teste
  // nunca se pula: sem sessão ele tem de falhar.
  test.skip(
    !process.env.CI && SEM_SESSAO,
    "o painel exige sessão real (E2E_TEST_EMAIL/E2E_TEST_PASSWORD)",
  );

  test("painel continua de pé quando o preflight falha", async ({ page }) => {
    const erros: string[] = [];
    page.on("pageerror", (err) => erros.push(err.message));
    const preflight = await simularEdge(page, "oracle-cookies-preflight", 502, {
      ok: false,
      error: "vault_unavailable",
      correlation_id: "e2e-test",
    });

    const painel = await abrirPainel(page);

    // A primeira chamada e o retry do react-query: só depois a falha é final.
    await expect.poll(() => preflight.total).toBeGreaterThanOrEqual(2);
    await expect(painel.locator('[aria-busy="true"]')).toHaveCount(0);
    await expect(
      painel.getByRole("button", { name: /Buscar decisores/i }),
    ).toBeVisible();
    await expect(
      page.getByText("Oracle v2 indisponível no momento"),
    ).toHaveCount(0);
    expect(erros).toEqual([]);
  });

  test("busca sem decisores mostra o estado vazio", async ({ page }) => {
    await simularEdge(page, "oracle-cookies-preflight", 200, {
      ok: true,
      all_ready: true,
      services: [],
      correlation_id: "e2e-test",
      duration_ms: 1,
    });
    const busca = await simularEdge(page, "oracle-search-decisors", 200, {
      session_id: "00000000-0000-4000-8000-000000000165",
      company: { id: 1, name: "Empresa E2E" },
      total_found: 0,
      inserted: 0,
      duplicates: 0,
      errors: [],
      departments_mapped: [],
      departments_not_found: [],
      correlation_id: "e2e-test",
    });

    const painel = await abrirPainel(page);
    await expect(
      painel.getByRole("status").filter({ hasText: "Vault de cookies OK" }),
    ).toBeVisible();
    await painel.getByLabel(/^Empresa$/).fill("Empresa E2E");
    await painel.getByText("Compras", { exact: true }).click();
    await painel.getByRole("button", { name: /Buscar decisores/i }).click();

    await expect(painel.getByText("Nenhum decisor nesta sessão")).toBeVisible();
    expect(busca.total).toBe(1);
  });
});
