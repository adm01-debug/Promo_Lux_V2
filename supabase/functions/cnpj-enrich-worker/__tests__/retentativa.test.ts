// E167 (Q04-J3): o que o robô da fila de CNPJ faz quando a consulta falha.
// Executa o handler de verdade, sem rede.
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  carregarEdge,
  filtroEq,
  pedidoDoCron,
} from "../../_shared/__tests__/_shims/edge";

afterEach(() => vi.unstubAllGlobals());

async function rodar(opcoes: {
  tentativas?: number;
  liberado?: boolean;
  fornecedor?: () => Response | Promise<Response>;
}) {
  const { tentativas = 1, liberado = true, fornecedor } = opcoes;
  const rede = vi.fn(async () => (fornecedor ?? (() => Response.json({})))());
  vi.stubGlobal("fetch", rede);
  const { handler, banco } = await carregarEdge(() => import("../index.ts"));
  banco.responder = (c) => {
    if (c.rpc === "cnpj_claim_enrich_jobs") {
      return {
        data: [
          {
            id: "item-1",
            cnpj: "11222333000181",
            attempts: tentativas,
            max_attempts: 5,
          },
        ],
      };
    }
    if (c.rpc === "cnpj_reserve_rate_slot") return { data: liberado };
    return undefined;
  };
  const res = await handler(pedidoDoCron());
  const { summary } = (await res.json()) as { summary: Record<string, number> };
  const atualizacao = banco.consultas.find(
    (c) => c.tabela === "cnpj_enrich_queue" && c.acao === "update",
  )!;
  expect(filtroEq(atualizacao, "id")).toBe("item-1");
  return { summary, item: atualizacao.dados as Record<string, unknown>, rede };
}

const semRede = () => {
  throw new Error("rede fora");
};

describe("cnpj-enrich-worker: falha volta para a fila", () => {
  it("erro de rede devolve o item como pendente, com nova tentativa no futuro", async () => {
    const { summary, item } = await rodar({ fornecedor: semRede });
    expect(summary).toMatchObject({ retried: 1, failed: 0 });
    expect(item).toMatchObject({ status: "pending", last_error: "cnpja_network: rede fora" });
    expect(Date.parse(item.next_retry_at as string)).toBeGreaterThan(
      Date.now(),
    );
  });

  it("na última tentativa o erro de rede encerra o item como falho", async () => {
    const { summary, item } = await rodar({
      tentativas: 5,
      fornecedor: semRede,
    });
    expect(summary).toMatchObject({ retried: 0, failed: 1 });
    expect(item.status).toBe("failed");
  });

  it("sem vaga no limite por minuto não consulta nem gasta tentativa", async () => {
    const { summary, item, rede } = await rodar({
      tentativas: 3,
      liberado: false,
    });
    expect(rede).not.toHaveBeenCalled();
    expect(summary.skipped).toBe(1);
    expect(item).toMatchObject({ status: "pending", attempts: 2 });
  });
});
