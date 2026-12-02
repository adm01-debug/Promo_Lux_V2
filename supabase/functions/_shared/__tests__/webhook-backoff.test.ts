import { describe, it, expect } from "vitest";
import {
  WEBHOOK_RETRY_DELAYS_MINUTES,
  webhookRetryDelayMs,
  webhookCircuitService,
} from "../webhook-backoff.ts";

const MIN = 60_000;

describe("webhookRetryDelayMs", () => {
  // Etapa 175: a tabela e o contrato publicado em docs/webhooks.md:109.
  it("segue exatamente 1min / 5min / 15min / 1h / 6h", () => {
    expect(WEBHOOK_RETRY_DELAYS_MINUTES).toEqual([1, 5, 15, 60, 360]);
    expect(webhookRetryDelayMs(1)).toBe(1 * MIN);
    expect(webhookRetryDelayMs(2)).toBe(5 * MIN);
    expect(webhookRetryDelayMs(3)).toBe(15 * MIN);
    expect(webhookRetryDelayMs(4)).toBe(60 * MIN);
    expect(webhookRetryDelayMs(5)).toBe(360 * MIN);
  });

  it("nunca devolve undefined fora da faixa", () => {
    expect(webhookRetryDelayMs(0)).toBe(1 * MIN);
    expect(webhookRetryDelayMs(-7)).toBe(1 * MIN);
    expect(webhookRetryDelayMs(99)).toBe(360 * MIN);
  });

  it("e monotonicamente crescente", () => {
    const seq = [1, 2, 3, 4, 5].map(webhookRetryDelayMs);
    expect(seq).toEqual([...seq].sort((a, b) => a - b));
    expect(new Set(seq).size).toBe(seq.length);
  });
});

describe("webhookCircuitService", () => {
  it("usa o host, nao o caminho nem a query", () => {
    expect(webhookCircuitService("https://cliente.com/hooks/a?x=1"))
      .toBe("webhook:cliente.com");
    expect(webhookCircuitService("https://cliente.com/hooks/b"))
      .toBe("webhook:cliente.com");
  });

  it("separa destinos diferentes, inclusive por porta", () => {
    expect(webhookCircuitService("https://a.com/h")).not.toBe(
      webhookCircuitService("https://b.com/h"),
    );
    expect(webhookCircuitService("https://a.com:8443/h")).toBe("webhook:a.com:8443");
  });

  it("normaliza caixa do host", () => {
    expect(webhookCircuitService("https://CLIENTE.com/h")).toBe("webhook:cliente.com");
  });

  it("nao gera chave a partir de URL invalida", () => {
    expect(webhookCircuitService("nao-e-url")).toBe("webhook:invalid-url");
    expect(webhookCircuitService("")).toBe("webhook:invalid-url");
  });
});
