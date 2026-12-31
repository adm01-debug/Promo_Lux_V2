// PROVA descartavel: a guarda tem de reprovar quando a pagina fica no login.
import { expect, test } from "@playwright/test";
import { exigirForaDoLogin } from "./auth";

test("guarda reprova em /login com a palavra Dashboard na tela", async ({ page }) => {
  await page.setContent("<div>Dashboard</div>");
  await page.goto("/login");
  await expect(page.locator("text=Dashboard").first()).toBeVisible({ timeout: 5_000 });
  expect(() => exigirForaDoLogin(page)).toThrow;   // nao lanca sincrono: conferido abaixo
  let recusou = false;
  try { await exigirForaDoLogin(page); } catch { recusou = true; }
  expect(recusou, "a guarda deixou passar a tela de login").toBe(true);
});

test("guarda aceita a tela protegida", async ({ page }) => {
  await page.setContent("<div>Dashboard</div>");
  await expect(exigirForaDoLogin(page)).resolves.toBeUndefined();
});
