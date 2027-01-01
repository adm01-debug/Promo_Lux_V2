// Teste estrutural do E038 (A-093): busca interrompida nao volta sozinha.
//
// O Cancelar grava `cancelled` no banco, mas as duas sincronizacoes com o
// fornecedor (cron `sync-gmaps-jobs` e a acao `list` autenticada) gravavam o
// status externo por cima. Enquanto o fornecedor ainda listava a busca, o job
// cancelado voltava para `working`/`completed` e o `sincronizaResultadosDoJob`
// era chamado de novo — gastando e gravando resultado de uma busca que o
// usuario tinha mandado parar. A maquina de estados so libera `cancelled` por
// RETRY (a tela); as duas sincronizacoes precisam consultar isso.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  canTransitionScrapeJob,
  podeGravar,
} from "../../_shared/domain/scrape-job-machine.ts";

const fonte = readFileSync(new URL("../index.ts", import.meta.url), "utf8");

function blocoDoAutoSync(): string {
  const inicio = fonte.indexOf("async function runAutoSync(");
  const fim = fonte.indexOf("async function sincronizaResultadosDoJob(");
  expect(inicio, "o runAutoSync mudou de lugar").toBeGreaterThan(0);
  expect(fim, "o runAutoSync mudou de lugar").toBeGreaterThan(inicio);
  return fonte.slice(inicio, fim);
}

describe("scrape-job-machine: cancelled so sai por RETRY", () => {
  it("recusa voltar a trabalhar ou concluir", () => {
    expect(canTransitionScrapeJob("cancelled", "COMPLETE")).toBe(false);
    expect(canTransitionScrapeJob("cancelled", "WORK")).toBe(false);
    expect(canTransitionScrapeJob("cancelled", "START")).toBe(false);
    expect(podeGravar("cancelled", "COMPLETE")).toBe(false);
  });

  it("aceita o RETRY da tela", () => {
    expect(canTransitionScrapeJob("cancelled", "RETRY")).toBe(true);
    expect(canTransitionScrapeJob("failed", "RETRY")).toBe(true);
  });
});

describe("gmaps-proxy: sincronizacao respeita o cancelamento", () => {
  it("a sincronizacao agendada pula o job cancelado antes de qualquer gravacao", () => {
    const bloco = blocoDoAutoSync();
    const guarda = bloco.indexOf('row.status === "cancelled"');
    const update = bloco.indexOf('.from("scrape_jobs")\n        .update(');
    expect(guarda, "o guard de cancelado sumiu do runAutoSync").toBeGreaterThan(
      -1,
    );
    expect(update, "o update do runAutoSync mudou de forma").toBeGreaterThan(
      -1,
    );
    expect(guarda).toBeLessThan(update);
    // E o `continue` impede que o bloco de auto_sync rode para esse job.
    expect(bloco.slice(guarda, bloco.indexOf("updated++"))).toContain(
      "continue;",
    );
  });

  it("consulta a maquina de estados antes de gravar status vindo do fornecedor", () => {
    const bloco = blocoDoAutoSync();
    expect(bloco).toContain("podeGravar(");
    expect(bloco).toContain('"COMPLETE"');
  });

  it("nao chama a sincronizacao de resultados para job cancelado", () => {
    const bloco = blocoDoAutoSync();
    const chamada = bloco.indexOf("sincronizaResultadosDoJob(");
    const guarda = bloco.indexOf('status === "completed" && dono?.auto_sync');
    expect(
      chamada,
      "a chamada de resultados saiu do runAutoSync",
    ).toBeGreaterThan(0);
    // A chamada fica depois do guard de cancelado, que ja deu `continue`.
    expect(guarda).toBeLessThan(chamada);
  });

  it("a acao list autenticada tambem pula o cancelado", () => {
    const inicio = fonte.indexOf('action === "list" && req.method === "GET"');
    const fim = fonte.indexOf('action === "create" && req.method === "POST"');
    expect(inicio).toBeGreaterThan(0);
    expect(fim).toBeGreaterThan(inicio);
    const bloco = fonte.slice(inicio, fim);
    const guarda = bloco.indexOf('existing.status === "cancelled"');
    const update = bloco.indexOf(
      '.from("scrape_jobs")\n                .update(',
    );
    expect(guarda, "o guard de cancelado sumiu da acao list").toBeGreaterThan(
      -1,
    );
    expect(update).toBeGreaterThan(-1);
    expect(guarda).toBeLessThan(update);
  });

  it("repete o DELETE externo quando o fornecedor ainda roda a busca cancelada", () => {
    const bloco = blocoDoAutoSync();
    expect(bloco).toContain("sync_cancel_retry_error");
    expect(bloco.split('method: "DELETE"').length).toBeGreaterThan(1);
  });
});
