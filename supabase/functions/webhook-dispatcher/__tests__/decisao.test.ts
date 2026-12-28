import { describe, it, expect } from "vitest";
import { decidirEntrega, MAX_ATTEMPTS_WEBHOOK } from "../decisao.ts";

/**
 * E168 — decisao do despachante de webhooks (Q04-J7).
 *
 * A spec cita os cenarios J7-10 a J7-14: 400/401/404 desistem na hora, 429
 * espera mais, tempo esgotado continua tentando. Antes nada disso era testado.
 */
describe("decidirEntrega — 2xx", () => {
  it("200 entrega e nao conta falha", () => {
    const d = decidirEntrega(200, 1);
    expect(d.status).toBe("success");
    expect(d.motivo).toBe("entregue");
    expect(d.contaComoFalhaDoDestino).toBe(false);
    expect(d.contaComoFalhaDoWebhook).toBe(false);
  });

  it("204 tambem entrega", () => {
    expect(decidirEntrega(204, 3).status).toBe("success");
  });
});

describe("decidirEntrega — 4xx definitivo vai direto para a fila morta", () => {
  it.each([400, 401, 403, 404, 410, 422])("HTTP %s nao retenta", (status) => {
    const d = decidirEntrega(status, 1);
    expect(d.status).toBe("failed");
    expect(d.motivo).toBe("definitivo");
    expect(d.contaComoFalhaDoWebhook).toBe(true);
  });

  it("4xx definitivo NAO abre o disjuntor: o host esta de pe", () => {
    expect(decidirEntrega(404, 1).contaComoFalhaDoDestino).toBe(false);
    expect(decidirEntrega(401, 1).contaComoFalhaDoDestino).toBe(false);
  });

  it("404 na ultima tentativa continua sendo definitivo", () => {
    expect(decidirEntrega(404, MAX_ATTEMPTS_WEBHOOK).motivo).toBe("definitivo");
  });
});

describe("decidirEntrega — falha temporaria retenta", () => {
  it.each([408, 425, 500, 502, 503, 504])("HTTP %s volta para a fila", (status) => {
    const d = decidirEntrega(status, 1);
    expect(d.status).toBe("retrying");
    expect(d.motivo).toBe("temporario");
    expect(d.contaComoFalhaDoDestino).toBe(true);
    expect(d.contaComoFalhaDoWebhook).toBe(false);
  });

  it("tempo esgotado (sem status) continua tentando", () => {
    const d = decidirEntrega(null, 2);
    expect(d.status).toBe("retrying");
    expect(d.motivo).toBe("temporario");
  });

  it("na ultima tentativa vira fila morta e conta falha", () => {
    const d = decidirEntrega(503, MAX_ATTEMPTS_WEBHOOK);
    expect(d.status).toBe("failed");
    expect(d.motivo).toBe("tentativas_esgotadas");
    expect(d.contaComoFalhaDoWebhook).toBe(true);
  });

  it("uma tentativa antes da ultima ainda retenta", () => {
    expect(decidirEntrega(503, MAX_ATTEMPTS_WEBHOOK - 1).status).toBe("retrying");
  });
});

describe("decidirEntrega — 429 espera mais", () => {
  it("429 usa um degrau de espera a mais que a tentativa", () => {
    expect(decidirEntrega(429, 1).espera).toBe(2);
    expect(decidirEntrega(429, 3).espera).toBe(4);
  });

  it("5xx usa o degrau da propria tentativa", () => {
    expect(decidirEntrega(503, 3).espera).toBe(3);
  });

  it("429 na ultima tentativa ainda vira fila morta", () => {
    expect(decidirEntrega(429, MAX_ATTEMPTS_WEBHOOK).status).toBe("failed");
  });
});
