// E427: itens da fila guardavam o CNPJ COM mascara e o CNPJá recusava com
// `taxId must be a string that obeys cnpj` (21 itens falharam 100% assim).
// A consulta tem de sair com 14 digitos.
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  carregarEdge,
  pedidoDoCron,
} from "../../_shared/__tests__/_shims/edge";

afterEach(() => vi.unstubAllGlobals());

async function rodar(cnpj: string) {
  const urls: string[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (u: string) => {
      urls.push(String(u));
      return Response.json({
        company: { name: "ACME" },
        taxId: "11222333000181",
      });
    }),
  );
  const { handler, banco } = await carregarEdge(() => import("../index.ts"));
  banco.responder = (c) => {
    if (c.rpc === "cnpj_claim_enrich_jobs") {
      return {
        data: [{ id: "item-1", cnpj, attempts: 1, max_attempts: 5 }],
      };
    }
    if (c.rpc === "cnpj_reserve_rate_slot") return { data: true };
    return undefined;
  };
  const res = await handler(pedidoDoCron());
  const { summary } = (await res.json()) as { summary: Record<string, number> };
  return { urls, summary, banco };
}

describe("cnpj-enrich-worker: CNPJ da fila", () => {
  it("consulta o provedor sem mascara", async () => {
    const { urls, summary } = await rodar("11.222.333/0001-81");
    expect(urls.length).toBe(1);
    expect(urls[0]).toMatch(/\/11222333000181$/);
    expect(urls[0]!.split("/").pop()).toBe("11222333000181");
    expect(summary.completed).toBe(1);
    expect(summary.failed).toBe(0);
  });

  it("grava o cache com 14 digitos", async () => {
    const { banco } = await rodar("11.222.333/0001-81");
    const cache = banco.consultas.find(
      (c) => c.tabela === "cnpj_enrich_cache" && c.acao === "upsert",
    );
    expect((cache?.dados as Record<string, unknown>)?.cnpj).toBe(
      "11222333000181",
    );
  });

  it("recusa item sem 14 digitos em vez de gastar chamada", async () => {
    const { urls, summary, banco } = await rodar("112223");
    expect(urls.length).toBe(0);
    expect(summary.failed).toBe(1);
    const upd = banco.consultas.find(
      (c) => c.tabela === "cnpj_enrich_queue" && c.acao === "update",
    );
    expect((upd?.dados as Record<string, unknown>)?.last_error).toBe(
      "cnpj_invalido",
    );
  });
});
