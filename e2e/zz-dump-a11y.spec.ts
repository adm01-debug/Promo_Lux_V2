import { test } from "../playwright-fixture";
import AxeBuilder from "@axe-core/playwright";
test("dump", async ({ page }) => {
  await page.goto("/login");
  await page.getByText("Explorar em modo demonstração").click();
  await page.waitForTimeout(2000);
  await page.goto("/settings");
  await page.waitForTimeout(3000);
  const r = await new AxeBuilder({ page }).withTags(["wcag2a","wcag2aa"]).analyze();
  for (const v of r.violations) for (const n of v.nodes)
    console.log("VIOL|", v.id, "|", n.target.join(" "), "|", (n.failureSummary||"").replace(/\n/g," ").slice(0,240));
});
