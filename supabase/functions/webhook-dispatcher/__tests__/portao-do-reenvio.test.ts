// Teste estrutural do portao de organizacao do reenvio manual (etapa 032 / G12-2, prova em E168).
//
// O client e service_role e ignora RLS, entao a policy "Admins replay
// deliveries" nao protegia este caminho: qualquer sessao autenticada reenviava
// entrega de qualquer organizacao, inclusive para o endpoint de outro cliente.
//
// Mutacoes que este teste pega: tirar a exigencia de delivery_id, tirar o
// has_org_role, ou baixar o papel minimo de admin para sdr.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const fonte = readFileSync(new URL("../index.ts", import.meta.url), "utf8");

/** O bloco que roda quando quem chama e' um usuario (nao o cron). */
function blocoDoUsuario(): string {
  const inicio = fonte.indexOf("if (authedUserId) {");
  expect(inicio, "o portao de usuario mudou de lugar").toBeGreaterThan(0);
  const fim = fonte.indexOf("let candidatesQ");
  expect(fim, "o fim do portao de usuario mudou de lugar").toBeGreaterThan(inicio);
  return fonte.slice(inicio, fim);
}

describe("webhook-dispatcher: reenvio manual so de entrega da propria organizacao", () => {
  it("sessao de usuario nao dispara lote (exige delivery_id)", () => {
    expect(blocoDoUsuario()).toContain("forbidden_bulk_dispatch");
  });

  it("entrega inexistente devolve 404", () => {
    expect(blocoDoUsuario()).toContain("delivery_not_found");
  });

  it("exige papel admin na organizacao dona da entrega", () => {
    const bloco = blocoDoUsuario();
    expect(bloco).toContain("has_org_role");
    expect(bloco).toContain('_min_role: "admin"');
    expect(bloco).toContain("forbidden_organization");
  });

  it("confere a organizacao da entrega, nao a do chamador", () => {
    expect(blocoDoUsuario()).toContain('.from("webhook_deliveries")');
    expect(blocoDoUsuario()).toContain('select("organization_id")');
  });

  it("erro do banco na checagem de papel nao vira liberacao", () => {
    const bloco = blocoDoUsuario();
    const posicoes = bloco.indexOf("permErr");
    expect(posicoes).toBeGreaterThan(0);
    expect(bloco).toContain("status: 500");
  });
});
