// Etapa 180 / G22-6 — a API publica nao devolve a mensagem crua do banco.
//
// Antes desta correcao, as cinco saidas de falha do PostgREST mandavam
// `error.message` direto no corpo: nome de coluna, nome de constraint e, em
// alguns casos, o proprio SQL. Quem tem chave de API podia mapear o interior
// do banco a partir de mensagens de erro.
//
// O contrato agora tem duas metades que precisam andar juntas:
//   1. o cliente recebe texto generico + `code` estavel + `correlation_id`;
//   2. o detalhe real continua indo para o log e para `error_message` do
//      api_request_logs, amarrado pela MESMA correlacao.
//
// O entry point e Deno + IO, entao o contrato e conferido na fonte, como em
// `idempotencia.test.ts`.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const fonte = readFileSync(new URL("../index.ts", import.meta.url), "utf8");

describe("public-api: erro de banco nao vaza para o cliente", () => {
  it("nenhuma resposta devolve error.message no corpo", () => {
    expect(fonte).not.toContain("{ error: error.message }");
  });

  it("usa o helper que troca o detalhe por texto seguro", () => {
    expect(fonte).toContain("corpoDeErroDeBanco(");
    // As cinco saidas de falha (lista, um registro, insert, update, delete).
    expect((fonte.match(/corpoDeErroDeBanco\(/g) ?? []).length).toBeGreaterThanOrEqual(5);
  });

  it("o corpo do cliente vem do formato unico de erro", () => {
    expect(fonte).toContain('from "../_shared/erro-resposta.ts"');
    expect(fonte).toContain("corpoDeErro(codigo, mensagem, correlacao)");
  });

  it("o detalhe real continua no log e no api_request_logs", () => {
    // `errorMessage` e o argumento que alimenta error_message na auditoria.
    expect(fonte).toContain("error.message, { \"x-correlation-id\": corr }");
    const helper = fonte.slice(fonte.indexOf("const corpoDeErroDeBanco"));
    expect(helper.slice(0, 700)).toContain("logErro(");
    expect(helper.slice(0, 700)).toContain("detalhe?.message");
  });

  it("a correlacao do corpo e a mesma que volta no cabecalho", () => {
    expect(fonte).toContain('"x-correlation-id": corr');
    expect(fonte).toContain("const corr = novaCorrelacao();");
  });

  it("gravacao continua aceitando cabecalho extra para levar a correlacao", () => {
    expect(fonte).toContain("extraHeaders: Record<string, string> = {},");
    expect(fonte).toContain("respond(body, status, errorMessage, extraHeaders)");
  });
});
