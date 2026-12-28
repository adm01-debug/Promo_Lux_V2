import { describe, it, expect } from "vitest";
import {
  decidirCache,
  decidirProvedor,
  decisaoDeRede,
  TTL_NOT_FOUND_MS,
  TTL_SUCCESS_MS,
} from "../decisao";

/**
 * E167 (Q04-J3) — CNPJ repetido usa o cache em vez de pagar de novo.
 *
 * Extraido da cnpj-enrich para poder ser testado sem rede nem banco: cada
 * consulta ao provedor custa requisicao, e com chave custa credito.
 */

const AGORA = new Date("2026-12-28T12:00:00.000Z").getTime();
const em = (ms: number) => new Date(AGORA + ms).toISOString();

describe("decidirCache — cache de CNPJ", () => {
  it("sem registro, consulta o provedor", () => {
    expect(decidirCache(null, AGORA)).toEqual({ tipo: "consultar", motivo: "sem_cache" });
  });

  it("resultado com pontuacao, ainda valido, vem do cache (sem custo)", () => {
    const decisao = decidirCache(
      { source: "cnpja", status: "success", payload: { razao_social: "ACME" }, expires_at: em(1000) },
      AGORA,
    );
    expect(decisao.tipo).toBe("cache_hit");
    if (decisao.tipo !== "cache_hit") return;
    expect(decisao.status).toBe("success");
    expect(decisao.payload).toEqual({ razao_social: "ACME" });
  });

  it("CNPJ inexistente tambem e cacheado e nao e consultado de novo", () => {
    const decisao = decidirCache(
      { source: "cnpja", status: "not_found", payload: null, expires_at: em(1000) },
      AGORA,
    );
    expect(decisao.tipo).toBe("cache_hit");
    if (decisao.tipo !== "cache_hit") return;
    expect(decisao.status).toBe("not_found");
  });

  it("cache vencido volta a consultar o provedor", () => {
    expect(
      decidirCache(
        { source: "cnpja", status: "success", payload: {}, expires_at: em(-1) },
        AGORA,
      ),
    ).toEqual({ tipo: "consultar", motivo: "vencido" });
  });

  it("data de vencimento ilegivel nao vira cache eterno", () => {
    expect(
      decidirCache(
        { source: "cnpja", status: "success", payload: {}, expires_at: "sem-data" },
        AGORA,
      ),
    ).toEqual({ tipo: "consultar", motivo: "vencido" });
  });

  it("registro sem status conhecido nao serve", () => {
    expect(
      decidirCache(
        { source: "cnpja", status: "lixo", payload: {}, expires_at: em(1000) },
        AGORA,
      ),
    ).toEqual({ tipo: "consultar", motivo: "sem_cache" });
  });

  it("TTL de sucesso e maior que o de inexistente", () => {
    expect(TTL_SUCCESS_MS).toBeGreaterThan(TTL_NOT_FOUND_MS);
  });
});

describe("decidirProvedor — resposta do provedor", () => {
  it("200 grava no cache com TTL de sucesso", () => {
    expect(decidirProvedor(200)).toEqual({ tipo: "salvar", ttlMs: TTL_SUCCESS_MS });
  });

  it("404 e resultado, nao erro, e tem TTL curto", () => {
    expect(decidirProvedor(404)).toEqual({ tipo: "not_found", ttlMs: TTL_NOT_FOUND_MS });
  });

  it("429 devolve o item para a fila", () => {
    const d = decidirProvedor(429, "limite");
    expect(d.tipo).toBe("enfileirar");
    if (d.tipo !== "enfileirar") return;
    expect(d.motivo).toBe("provedor_sem_vaga");
  });

  it("500 e 503 tambem voltam para a fila (provedor instavel)", () => {
    for (const status of [500, 502, 503]) {
      const d = decidirProvedor(status, "caiu");
      expect(d.tipo).toBe("enfileirar");
      if (d.tipo !== "enfileirar") continue;
      expect(d.motivo).toBe("provedor_instavel");
      expect(d.detalhe).toContain(`provider_${status}`);
    }
  });

  it("401 e 400 sao erro do pedido e sobem como falha", () => {
    expect(decidirProvedor(401)).toEqual({ tipo: "falhar", status: 401 });
    expect(decidirProvedor(400)).toEqual({ tipo: "falhar", status: 400 });
  });

  it("falha de rede devolve o CNPJ para a fila, sem erro para o usuario", () => {
    const d = decisaoDeRede("ECONNRESET");
    expect(d.tipo).toBe("enfileirar");
    expect(d.motivo).toBe("network_error");
    expect(d.detalhe).toBe("ECONNRESET");
  });
});
