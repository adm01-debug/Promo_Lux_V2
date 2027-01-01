// Teste estrutural da sincronizacao de resultados (etapa 053 / G16-1).
//
// O `sync-results` foi escrito como "buscar de novo": para um job cujo fallback
// ja pagou a Places API e gravou as empresas, o auto_sync chamava a MESMA busca
// paga outra vez para chegar ao mesmo resultado. O contrato agora e reconciliar
// o que ja esta gravado antes de qualquer chamada externa.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const fonte = readFileSync(new URL("../index.ts", import.meta.url), "utf8");

/** Corpo do `sync-results`, ate o proximo action. */
/** Corpo do helper que faz a chamada paga (item 24). */
function blocoDoHelper(): string {
  const inicio = fonte.indexOf("async function sincronizaResultadosDoJob(");
  expect(inicio, "o helper da sincronizacao mudou de lugar").toBeGreaterThan(0);
  const fim = fonte.indexOf("\nserve(", inicio);
  expect(fim, "o helper da sincronizacao mudou de lugar").toBeGreaterThan(inicio);
  return fonte.slice(inicio, fim);
}

function blocoDoSync(): string {
  const inicio = fonte.indexOf('action === "sync-results"');
  const fim = fonte.indexOf('action === "export"');
  expect(inicio, "o sync-results mudou de lugar").toBeGreaterThan(0);
  expect(fim, "o sync-results mudou de lugar").toBeGreaterThan(inicio);
  return fonte.slice(inicio, fim);
}

describe("gmaps-proxy: sync-results nao paga duas vezes pela mesma busca", () => {
  it("confere o que ja esta gravado antes de chamar o provedor", () => {
    const bloco = blocoDoSync();
    // A chamada paga saiu do handler para o helper (item 24): o que importa e
    // que o handler so chega nela depois de conferir o que ja esta gravado.
    const helper = blocoDoHelper();
    const guarda = bloco.indexOf('from("scrape_results")');
    const places = bloco.indexOf("sincronizaResultadosDoJob(");
    const download = helper.indexOf("/download");
    // E063: a consulta paga do helper passa pelo teto único.
    expect(helper, "o download saiu do helper").toContain("fetchPlacesComTeto(");
    expect(guarda, "o guard de resultados gravados sumiu").toBeGreaterThan(-1);
    expect(places).toBeGreaterThan(guarda);
    expect(download).toBeGreaterThan(guarda);
  });

  it("conta sem baixar as linhas", () => {
    const bloco = blocoDoSync();
    expect(bloco).toContain('count: "exact"');
    expect(bloco).toContain("head: true");
  });

  it("devolve o sync reconciliado, sem inventar empresas criadas", () => {
    const bloco = blocoDoSync();
    expect(bloco).toContain("reconciled: true");
    expect(bloco).toContain("companies_created: 0");
  });
});
