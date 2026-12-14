import { describe, expect, it } from "vitest";
import {
  custoDaTentativa,
  executarWaterfall,
  linhaDeCusto,
  precoPorChamada,
  type ExecutorDeProvider,
  type TabelaDePrecos,
} from "../enrichment-waterfall.ts";

const precos: TabelaDePrecos[] = [
  { provider: "leadcontact", capability: "email", unit_cost_usd: 0.05 },
  { provider: "lusha", capability: "both", unit_cost_usd: 0.12 },
];

function relogio(): () => number {
  let t = 0;
  return () => {
    t += 100;
    return t;
  };
}

const hit = (provider: string, campos = ["email"]): ExecutorDeProvider => ({
  provider,
  execution: async () => ({ status: "hit", campos }),
});

const miss = (provider: string): ExecutorDeProvider => ({
  provider,
  execution: async () => ({ status: "miss", campos: [] }),
});

const falha = (provider: string, httpStatus = 429): ExecutorDeProvider => ({
  provider,
  execution: async () => ({ status: "error", campos: [], httpStatus, erro: "rate limit" }),
});

describe("precoPorChamada", () => {
  it("usa o preco exato da capacidade quando existe", () => {
    expect(precoPorChamada(precos, "leadcontact", "email")).toBe(0.05);
  });

  it("cai no preco 'both' quando nao ha preco por capacidade", () => {
    expect(precoPorChamada(precos, "lusha", "phone")).toBe(0.12);
  });

  it("sem preco cadastrado, custo e zero (nao inventa valor)", () => {
    expect(precoPorChamada(precos, "apollo", "email")).toBe(0);
  });
});

describe("executarWaterfall", () => {
  it("para no primeiro hit e nao cobra os providers seguintes", async () => {
    const chamados: string[] = [];
    const primeiro: ExecutorDeProvider = {
      provider: "leadcontact",
      execution: async () => {
        chamados.push("leadcontact");
        return { status: "hit", campos: ["email"] };
      },
    };
    const segundo: ExecutorDeProvider = {
      provider: "lusha",
      execution: async () => {
        chamados.push("lusha");
        return { status: "hit", campos: ["email"] };
      },
    };
    const passos = await executarWaterfall([primeiro, segundo], "email", precos, relogio());
    expect(chamados).toEqual(["leadcontact"]);
    expect(passos).toHaveLength(1);
    expect(passos[0]).toMatchObject({ provider: "leadcontact", attempt_order: 1, status: "hit" });
  });

  it("miss no primeiro provider segue para o segundo e registra a ordem", async () => {
    const passos = await executarWaterfall([miss("leadcontact"), hit("lusha")], "email", precos, relogio());
    expect(passos.map((p) => p.provider)).toEqual(["leadcontact", "lusha"]);
    expect(passos.map((p) => p.attempt_order)).toEqual([1, 2]);
    expect(passos[1].fields_found).toEqual(["email"]);
  });

  it("erro nao interrompe a cadeia: o proximo provider ainda tem chance", async () => {
    const passos = await executarWaterfall([falha("leadcontact"), hit("lusha")], "email", precos, relogio());
    expect(passos).toHaveLength(2);
    expect(passos[0]).toMatchObject({ status: "error", http_status: 429, error_message: "rate limit" });
    expect(passos[1].status).toBe("hit");
  });

  it("excecao do executor vira linha de erro em vez de derrubar a tentativa", async () => {
    const quebrado: ExecutorDeProvider = {
      provider: "leadcontact",
      execution: async () => {
        throw new Error("boom");
      },
    };
    const passos = await executarWaterfall([quebrado, miss("lusha")], "phone", precos, relogio());
    expect(passos[0]).toMatchObject({ provider: "leadcontact", status: "error", error_message: "boom" });
    expect(passos[1].provider).toBe("lusha");
  });

  it("todos miss: custo soma todas as chamadas feitas", async () => {
    const passos = await executarWaterfall([miss("leadcontact"), miss("lusha")], "email", precos, relogio());
    expect(passos).toHaveLength(2);
    expect(custoDaTentativa(passos)).toBe(0.17);
  });

  it("latencia e medida por chamada", async () => {
    const passos = await executarWaterfall([miss("leadcontact")], "email", precos, relogio());
    expect(passos[0].latency_ms).toBe(100);
  });
});

describe("linhaDeCusto", () => {
  it("monta a linha de enrichment_provider_runs com a tentativa e o contato", () => {
    const linha = linhaDeCusto("org-1", "contato-1", "tentativa-1", {
      provider: "leadcontact",
      capability: "email",
      attempt_order: 1,
      status: "hit",
      fields_found: ["email"],
      cost_estimated: 0.05,
      latency_ms: 100,
      http_status: 200,
      error_message: null,
    });
    expect(linha).toMatchObject({
      organization_id: "org-1",
      contact_id: "contato-1",
      attempt_id: "tentativa-1",
      provider: "leadcontact",
      capability: "email",
      attempt_order: 1,
      status: "hit",
      cost_estimated: 0.05,
    });
  });
});