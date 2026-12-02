// Teste estrutural da chave de idempotencia da API publica (etapa 165 / G31-3).
//
// O entry point e Deno + IO (auth, rate limit, PostgREST), entao o contrato e
// conferido na fonte, como em `gmaps-proxy/__tests__/contingencia-grava.test.ts`.
// O que precisa continuar valendo: a chave e RESERVADA antes da gravacao, o
// reenvio devolve a resposta guardada, e sem o cabecalho nada muda.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const fonte = readFileSync(new URL("../index.ts", import.meta.url), "utf8");

describe("public-api: Idempotency-Key nas gravacoes", () => {
  it("aceita o cabecalho no CORS (senao o navegador nem manda)", () => {
    const cors = fonte.slice(fonte.indexOf("Access-Control-Allow-Headers"), fonte.indexOf("Access-Control-Allow-Methods"));
    expect(cors).toContain("idempotency-key");
  });

  it("so olha o cabecalho em rota de gravacao", () => {
    expect(fonte).toContain('const idempotencyKey = isWrite && rotaDeGravacao ? req.headers.get("idempotency-key") : null;');
  });

  it("reserva a chave ANTES de gravar no recurso", () => {
    const reserva = fonte.indexOf('.insert({ user_id, key: idempotencyKey, response_body: {}, status_code: 0 })');
    // Etapa 128 quebrou o literal em varias linhas (passou a gravar tambem
    // `organization_id`); o que o teste garante continua sendo a ORDEM.
    const gravacao = fonte.indexOf("const insert = {");
    expect(reserva).toBeGreaterThan(0);
    expect(gravacao).toBeGreaterThan(reserva);
  });

  it("reenvio com a chave ja concluida devolve a resposta guardada", () => {
    expect(fonte).toContain('"x-idempotency-hit": "true"');
    expect(fonte).toContain("respond(guardada.response_body, guardada.status_code");
  });

  it("reenvio durante a primeira requisicao recebe 409", () => {
    expect(fonte).toContain("guardada.status_code === 0");
    expect(fonte).toMatch(/still in progress"\s*\},\s*409/);
  });

  it("falha de infraestrutura na reserva nao grava mesmo assim", () => {
    const bloco = fonte.slice(fonte.indexOf('reservaErr && reservaErr.code !== "23505"'));
    expect(bloco.slice(0, 600)).toContain("503");
  });

  it("as tres rotas de gravacao fecham pela reserva", () => {
    // POST, PATCH e DELETE devolvem por respondGravacao (grava a resposta no
    // sucesso, libera a reserva na falha).
    expect((fonte.match(/respondGravacao\(/g) ?? []).length).toBeGreaterThanOrEqual(9);
    expect(fonte).toContain("await liberarReserva();");
  });

  it("excecao inesperada libera a reserva (chave nao trava para sempre)", () => {
    const captura = fonte.slice(fonte.lastIndexOf("} catch (e) {"));
    expect(captura).toContain("liberarReservaPendente");
  });

  it("sem o cabecalho a gravacao nao toca idempotency_keys", () => {
    // Todo acesso a tabela esta dentro de um `if (idempotencyKey)` ou de um
    // helper que comeca checando a chave.
    expect(fonte).toContain("if (!idempotencyKey) return;");
    expect(fonte).toContain("if (idempotencyKey) {");
  });
});
