// Teste estrutural da consulta a `org_proxies` (etapa 033 / G12-3, prova em E168).
//
// O client do gmaps-proxy e service_role e ignora RLS. Sem o filtro de
// organizacao, a raspagem de uma organizacao usava — e entregava ao scraper
// externo — as credenciais de proxy de outra. `org_proxies` e admin-only, mas
// isso nao protege a leitura feita pelo servidor.
//
// A mutacao que este teste pega: apagar a linha `.eq("organization_id", userOrgId)`
// dessa consulta.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const fonte = readFileSync(new URL("../index.ts", import.meta.url), "utf8");

/** A consulta completa a org_proxies (do `.from` ate o fim do encadeamento). */
function consultaDeProxies(): string {
  const inicio = fonte.indexOf('.from("org_proxies")');
  expect(inicio, "a consulta a org_proxies mudou de lugar").toBeGreaterThan(0);
  const fim = fonte.indexOf("orgProxies =", inicio);
  expect(fim, "o fim da consulta a org_proxies mudou de lugar").toBeGreaterThan(inicio);
  return fonte.slice(inicio, fim);
}

describe("gmaps-proxy: proxies sempre filtrados pela organizacao do pedido", () => {
  it("filtra por organization_id igual ao da requisicao", () => {
    expect(consultaDeProxies()).toContain('.eq("organization_id", userOrgId)');
  });

  it("nao filtra pelo usuario, que veria menos do que a organizacao tem", () => {
    expect(consultaDeProxies()).not.toContain("user_id");
  });

  it("so considera proxy ativo", () => {
    expect(consultaDeProxies()).toContain('.eq("is_active", true)');
  });

  it("sem organizacao identificada, nao consulta proxy nenhum", () => {
    // A consulta fica dentro de `if (userOrgId && ...)`: sem org, lista vazia.
    const antes = fonte.slice(Math.max(0, fonte.indexOf('.from("org_proxies")') - 400), fonte.indexOf('.from("org_proxies")'));
    expect(antes).toContain("if (userOrgId");
  });
});
