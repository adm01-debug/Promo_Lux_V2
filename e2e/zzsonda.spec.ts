import { test, expect } from "@playwright/test";
import { enterDemoMode, navigateToView } from "./helpers/auth";
import { aguardarEstabilizacao } from "../playwright-fixture";

test("sonda erro2", async ({ page }) => {
  const erros: string[] = [];
  page.on("pageerror", (e) => erros.push("P:" + e.message.slice(0, 300)));
  page.on("console", (m) => { if (m.type() === "error" && !m.text().includes("ERR_NAME") && !m.text().includes("script tag")) erros.push("C:" + m.text().slice(0, 600)); });
  await enterDemoMode(page);
  await navigateToView(page, /Empresas/);
  await expect(page.getByText("Empresas Identificadas")).toBeVisible({ timeout: 8000 });
  await aguardarEstabilizacao(page);
  await page.getByRole("button", { name: /^Abrir / }).first().focus();
  await page.keyboard.press("Enter");
  await page.waitForTimeout(1500);
  console.log("ERROS=" + JSON.stringify(erros.slice(0, 4), null, 1));
});
