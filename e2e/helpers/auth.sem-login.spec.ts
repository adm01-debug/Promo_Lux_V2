// PROVA descartavel: a guarda tem de reprovar quando a pagina fica no login.
import { expect, test } from "@playwright/test";
import { exigirForaDoLogin } from "./auth";

async function pagina(page: import("@playwright/test").Page, caminho: string, html = "<div>Dashboard</div>") {
  await page.route("**/*", (r) =>
    r.fulfill({ status: 200, contentType: "text/html", body: `<!doctype html><html><body>${html}</body></html>` }),
  );
  await page.goto(caminho);
}

test("reprova em /login mesmo achando a palavra Dashboard", async ({ page }) => {
  await pagina(page, "/login");
  await expect(page.locator("text=Dashboard")).toBeVisible();
  let recusou = false;
  try { await exigirForaDoLogin(page); } catch { recusou = true; }
  expect(recusou, "a guarda deixou passar a tela de login").toBe(true);
});

test("reprova em /auth e com sobra na query", async ({ page }) => {
  await pagina(page, "/auth");
  let r1 = false; try { await exigirForaDoLogin(page); } catch { r1 = true; }
  expect(r1, "/auth passou").toBe(true);
  await pagina(page, "/dashboard?redirect=%2Fconfiguracoes");
  let r2 = false; try { await exigirForaDoLogin(page); } catch { r2 = true; }
  expect(r2, "query de redirecionamento passou").toBe(true);
});

test("aceita a tela protegida", async ({ page }) => {
  await pagina(page, "/");
  await expect(exigirForaDoLogin(page)).resolves.toBeUndefined();
});
