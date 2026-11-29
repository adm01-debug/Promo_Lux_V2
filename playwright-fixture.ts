// `lovable-agent-playwright-config` é um pacote interno do ambiente Lovable,
// injetado só quando os testes rodam dentro da infraestrutura deles — não
// está publicado no npm registry público, então um `npm install`/CI comum
// falha ao resolvê-lo e as specs que importam daqui nem chegam a coletar
// (0 testes coletados, sem nenhum erro claro de asserção).
//
// Nenhuma spec deste repo usa fixtures além de `test`/`expect`/`page`
// padrão do Playwright, então reexportar direto de @playwright/test mantém
// o mesmo comportamento sem a dependência externa não resolvível.
// Override ou extensão de test/expect, se algum dia precisar, vai aqui.
export { test, expect } from "@playwright/test";

/**
 * O axe deve enxergar a página já assentada: no primeiro instante após o modo
 * demo, avisos e toasts ainda estão entrando/saindo por animação, e o axe lê o
 * par de cores de um quadro intermediário (fundo semitransparente sobre a
 * própria animação), acusando contraste que não existe na tela final.
 */
export async function aguardarEstabilizacao(page: import("@playwright/test").Page) {
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(800);
}
