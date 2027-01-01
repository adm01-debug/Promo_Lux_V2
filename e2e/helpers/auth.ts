import type { Page } from "@playwright/test";

/**
 * Enter the app via demo mode (no Supabase login required).
 * Used as default in E2E suites to avoid mutating real data.
 */
export async function enterDemoMode(page: Page) {
  await page.goto("/login");
  await page.getByText("Explorar em modo demonstração").click();
  await page.waitForSelector("text=Dashboard", { timeout: 10_000 });
  await exigirForaDoLogin(page);
}

/**
 * Programmatic login by seeding the Supabase session into localStorage.
 * Falls back to demo mode if E2E_TEST_EMAIL / E2E_TEST_PASSWORD are not set.
 */
export async function loginOrDemo(page: Page) {
  const email = process.env.E2E_TEST_EMAIL;
  const password = process.env.E2E_TEST_PASSWORD;

  if (!email || !password) {
    await enterDemoMode(page);
    return;
  }

  await page.goto("/login");
  await page.getByPlaceholder("seu@email.com").fill(email);
  await page.locator('input[id="login-password"]').fill(password);
  await page.getByRole("button", { name: /^Entrar$/ }).click();
  await page.waitForSelector("text=Dashboard", { timeout: 15_000 });
  await exigirForaDoLogin(page);
}

/**
 * Prova que a sessao foi aceita de fato.
 *
 * Ate 31/12/2026 o unico sinal era `text=Dashboard`, que a propria tela de
 * login tambem mostra: quando a sessao nao colava, o teste media a tela de
 * login e passava. Agora a URL decide — login e `auth` significam que
 * ninguem entrou.
 */
export async function exigirForaDoLogin(page: Page) {
  const url = new URL(page.url());
  const rota = url.pathname.replace(/\/+$/, "") || "/";
  if (/^\/(login|auth|cadastro|signup)\b/i.test(rota) || url.search) {
    throw new Error(
      `sessao nao foi aceita: a pagina ficou em ${url.pathname}${url.search}. ` +
        "O teste estaria medindo a tela de login em vez da tela protegida.",
    );
  }
}

export async function navigateToView(page: Page, name: RegExp | string) {
  const re = typeof name === "string" ? new RegExp(name) : name;
  await page.getByRole("button", { name: re }).first().click();
}