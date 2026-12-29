// E167 (Q04-J3): CNPJ repetido usa o cache em vez de consultar de novo, e falha
// do fornecedor vira item na fila. Executa o handler de verdade, sem rede.
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  carregarEdge,
  filtroEq,
  pedido,
  type Consulta,
} from "../../_shared/__tests__/_shims/edge";

const CNPJ = "11222333000181";
const COM_PONTUACAO = "11.222.333/0001-81";
const DIA = 86_400_000;

afterEach(() => vi.unstubAllGlobals());

interface Cenario {
  cnpj?: string;
  cache?: { status: "success" | "not_found"; venceEmDias: number };
  fornecedor?: () => Response | Promise<Response>;
}

async function consultar({ cnpj = CNPJ, cache, fornecedor }: Cenario) {
  const rede = vi.fn(async () =>
    (fornecedor ?? (() => Response.json({ company: { name: "Nova" } })))(),
  );
  vi.stubGlobal("fetch", rede);
  const { handler, banco } = await carregarEdge(() => import("../index.ts"));
  banco.responder = (c) => {
    if (c.tabela === "cnpj_enrich_cache" && c.acao === "select" && cache) {
      return {
        data: {
          source: "cnpja_open",
          status: cache.status,
          payload: { name: "Do cache" },
          expires_at: new Date(
            Date.now() + cache.venceEmDias * DIA,
          ).toISOString(),
        },
      };
    }
    if (c.rpc === "cnpj_reserve_rate_slot") return { data: true };
    if (c.tabela === "cnpj_enrich_queue") return { data: { id: "item-1" } };
    return undefined;
  };
  const res = await handler(pedido({ cnpj }));
  const de = (tabela: string, acao: Consulta["acao"]) =>
    banco.consultas.filter((c) => c.tabela === tabela && c.acao === acao);
  return {
    status: res.status,
    corpo: (await res.json()) as Record<string, unknown>,
    banco,
    rede,
    fila: de("cnpj_enrich_queue", "insert"),
    gravadoNoCache: de("cnpj_enrich_cache", "upsert"),
  };
}

describe("cnpj-enrich: cache, consulta e fila", () => {
  it.each([CNPJ, COM_PONTUACAO])(
    "cache válido responde %s sem consultar o fornecedor",
    async (cnpj) => {
      const r = await consultar({
        cnpj,
        cache: { status: "success", venceEmDias: 1 },
      });
      expect(r.status).toBe(200);
      expect(r.corpo).toMatchObject({
        cached: true,
        data: { name: "Do cache" },
      });
      expect(r.rede).not.toHaveBeenCalled();
      expect(r.banco.consultas.some((c) => c.rpc)).toBe(false);
      const busca = r.banco.consultas.find(
        (c) => c.tabela === "cnpj_enrich_cache",
      )!;
      expect(filtroEq(busca, "cnpj")).toBe(CNPJ);
    },
  );

  it("CNPJ inexistente já conhecido responde 404 sem consultar", async () => {
    const r = await consultar({
      cache: { status: "not_found", venceEmDias: 1 },
    });
    expect(r.status).toBe(404);
    expect(r.rede).not.toHaveBeenCalled();
  });

  it("cache vencido consulta de novo e renova por 30 dias", async () => {
    const r = await consultar({
      cache: { status: "success", venceEmDias: -1 },
    });
    expect(r.rede).toHaveBeenCalledTimes(1);
    expect(r.corpo).toMatchObject({ cached: false, data: { name: "Nova" } });
    const gravado = r.gravadoNoCache[0].dados as {
      cnpj: string;
      status: string;
      expires_at: string;
    };
    expect(gravado).toMatchObject({ cnpj: CNPJ, status: "success" });
    expect((Date.parse(gravado.expires_at) - Date.now()) / DIA).toBeCloseTo(
      30,
      1,
    );
  });

  it("404 do fornecedor é guardado por 24 h", async () => {
    const r = await consultar({
      fornecedor: () => new Response("", { status: 404 }),
    });
    expect(r.status).toBe(404);
    const gravado = r.gravadoNoCache[0].dados as {
      status: string;
      expires_at: string;
    };
    expect(gravado.status).toBe("not_found");
    expect((Date.parse(gravado.expires_at) - Date.now()) / DIA).toBeCloseTo(
      1,
      1,
    );
  });

  it("erro de rede devolve 202 e põe o CNPJ na fila, sem gravar no cache", async () => {
    const r = await consultar({
      fornecedor: () => {
        throw new Error("rede fora");
      },
    });
    expect(r.status).toBe(202);
    expect(r.corpo).toMatchObject({
      queued: true,
      job_id: "item-1",
      reason: "network_error",
    });
    expect(r.fila[0].dados).toMatchObject({
      cnpj: CNPJ,
      requested_by: "usuario-1",
    });
    expect(r.gravadoNoCache).toHaveLength(0);
  });

  it.each([
    [429, "provider_rate_limited"],
    [503, "provedor_instavel"],
  ])("fornecedor com %i vai para a fila", async (status, reason) => {
    const r = await consultar({
      fornecedor: () => new Response("x", { status }),
    });
    expect(r.status).toBe(202);
    expect(r.corpo).toMatchObject({ reason });
    expect(r.fila).toHaveLength(1);
  });
});
