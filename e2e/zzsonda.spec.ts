import { test, expect } from "@playwright/test";
import { enterDemoMode, navigateToView } from "./helpers/auth";

test("sonda tab enter", async ({ page }) => {
  const erros: string[] = [];
  page.on("pageerror", (e) => erros.push(e.message));
  page.on("console", (m) => { if (m.type() === "error") erros.push("C:" + m.text()); });
  await enterDemoMode(page);
  await navigateToView(page, /^Empresas$/);
  await page.waitForTimeout(2000);
  console.log("LINHAS=" + (await page.getByRole("button", { name: /^Abrir / }).count()));
  console.log("DIALOGOS_ANTES=" + (await page.getByRole("dialog").count()));
  await page.keyboard.press("Tab");
  const focado = await page.evaluate(() => document.activeElement?.getAttribute("aria-label") ?? document.activeElement?.tagName);
  console.log("FOCO_APOS_TAB=" + focado);
  await page.keyboard.press("Enter");
  await page.waitForTimeout(1500);
  console.log("DIALOGOS_DEPOIS=" + (await page.getByRole("dialog").count()));
  console.log("ERROS=" + JSON.stringify(erros.slice(0, 6)));
});
