import { test, expect } from "../playwright-fixture";

const CELULAR = { width: 390, height: 844 };

async function entrarNaDemonstracao(page) {
  await page.goto("/login");
  await page
    .getByRole("button", { name: /^Explorar em modo demonstra/ })
    .click();
  await page.waitForSelector("text=Dashboard", { timeout: 15000 });
}

test.describe("Celular — telas principais", () => {
  test.use({ viewport: CELULAR });

  test.beforeEach(async ({ page }) => {
    await entrarNaDemonstracao(page);
  });

  test("painel inicial mostra o bloco de visao geral no celular", async ({
    page,
  }) => {
    await page.goto("/?view=dashboard");
    await expect(page.getByText(/Bom dia|Boa tarde|Boa noite/)).toBeVisible({
      timeout: 15000,
    });
    await expect(page.getByText("Modo Demonstração").first()).toBeVisible();
  });

  test("lista de empresas cabe na largura do celular sem rolagem horizontal", async ({
    page,
  }) => {
    await page.goto("/?view=companies");
    await expect(
      page.getByText("20 de 20 empresas", { exact: true }),
    ).toBeVisible({ timeout: 15000 });
    await expect(
      page.getByRole("columnheader", { name: "Empresa" }),
    ).toBeVisible();

    const rolagem = await page.evaluate(
      () =>
        document.documentElement.scrollWidth -
        document.documentElement.clientWidth,
    );
    expect(rolagem).toBeLessThanOrEqual(1);
  });

  test("lista de empresas troca os botoes por menu de acoes no celular", async ({
    page,
  }) => {
    await page.goto("/?view=companies");
    await expect(
      page.getByText("20 de 20 empresas", { exact: true }),
    ).toBeVisible({ timeout: 15000 });

    const menu = page.getByLabel("Ações de FinEdge Pagamentos");
    await expect(menu).toBeVisible();
    await menu.click();
    await expect(
      page.getByRole("menuitem", { name: /Ver detalhes/ }),
    ).toBeVisible();
    await expect(page.getByRole("menuitem", { name: /Editar/ })).toBeVisible();
  });

  test("colunas secundarias ficam ocultas no celular mas visiveis no computador", async ({
    page,
  }) => {
    await page.goto("/?view=companies");
    await expect(
      page.getByRole("columnheader", { name: "Empresa" }),
    ).toBeVisible({ timeout: 15000 });
    await expect(
      page.getByRole("columnheader", { name: "Setor" }),
    ).toBeHidden();
    await expect(
      page.getByRole("columnheader", { name: "Status" }),
    ).toBeHidden();

    await page.setViewportSize({ width: 1440, height: 900 });
    await expect(
      page.getByRole("columnheader", { name: "Setor" }),
    ).toBeVisible();
    await expect(
      page.getByRole("columnheader", { name: "Status" }),
    ).toBeVisible();
  });

  test("telas sem dados de exemplo mostram o aviso e o caminho de volta", async ({
    page,
  }) => {
    for (const view of ["map", "gmaps"]) {
      await page.goto("/?view=" + view);
      await expect(
        page.getByText(/não está disponível na demonstração/).first(),
      ).toBeVisible({ timeout: 15000 });
      await expect(
        page
          .getByRole("link", { name: /Voltar ao painel/ })
          .or(page.getByRole("button", { name: /Voltar ao painel/ })),
      ).toBeVisible();
    }
  });
});
