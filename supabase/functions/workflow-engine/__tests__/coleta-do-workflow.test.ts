/**
 * Executa o motor com banco e Google simulados, no caminho que roda em
 * producao: raspador externo fora do ar e Places API no lugar dele.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { executarWorkflow, type ContextoDeExecucao } from "../execucao.ts";

type Linha = Record<string, unknown>;
type Escrita = {
  tabela: string;
  op: "insert" | "update" | "upsert";
  dados: Linha;
};

const ORG = "org-1";

function bancoSimulado(workflow: Linha) {
  const escritas: Escrita[] = [];
  let seq = 0;
  const from = (tabela: string) => {
    let retorno: Linha[] = tabela === "workflows" ? [workflow] : [];
    const consulta: Record<string, unknown> = {};
    for (const m of [
      "select",
      "eq",
      "is",
      "in",
      "not",
      "gte",
      "order",
      "limit",
    ])
      consulta[m] = () => consulta;
    for (const op of ["insert", "update", "upsert"] as const)
      consulta[op] = (dados: Linha) => {
        escritas.push({ tabela, op, dados });
        retorno = [{ id: `${tabela}-${++seq}`, ...dados }];
        return consulta;
      };
    const uma = async () => ({ data: retorno[0] ?? null, error: null });
    consulta.single = uma;
    consulta.maybeSingle = uma;
    consulta.then = (ok: (v: unknown) => unknown) =>
      ok({ data: retorno, error: null, count: retorno.length });
    return consulta;
  };
  const rpc = async (nome: string) => ({
    data:
      nome === "claim_workflow_run"
        ? [{ attempt: 1 }]
        : // E063: o teto único da Places API confere o contador antes da consulta
          // paga; no banco simulado o contador está liberado.
          nome === "check_org_function_rate_limit"
          ? [{ allowed: true, current_count: 1, reset_at: null }]
          : null,
    error: null,
  });
  return { cliente: { from, rpc }, escritas };
}

async function executar(workflow: Linha) {
  const { cliente, escritas } = bancoSimulado({
    id: "wf-1",
    name: "Teste",
    organization_id: ORG,
    config: {},
    ...workflow,
  });
  const log = { info: vi.fn(), warn: vi.fn(), error: vi.fn() };
  const resultado = (await executarWorkflow({
    supabase: cliente,
    corsHeaders: {},
    requestId: "req-1",
    log,
    userId: "user-1",
    jwtDoUsuario: null,
    setRunLease: () => {},
    obterRunLease: () => null,
    setRunContexto: () => {},
    workflow_id: "wf-1",
    recalculate: false,
    start: 0,
    badRequest: () => new Response(),
    forbidden: () => new Response(null, { status: 403 }),
    notFound: () => new Response(null, { status: 404 }),
    callerRoleIn: async () => "admin",
    hasMinRole: () => true,
    ipcCriteriaDe: () => null,
    IPC_SCORE_COLUMNS: "*",
    IPC_SCORE_BATCH: 100,
    supabaseUrl: "https://exemplo.supabase.co",
    ipcQualifiedThreshold: async () => 60,
  } as unknown as ContextoDeExecucao)) as { results: Record<string, Linha> };
  expect(log.error).not.toHaveBeenCalled();
  return { resultado, escritas };
}

const COLETA = {
  id: "1",
  type: "scrape",
  phase: "scrape",
  config: { keywords: "padarias", location: "Curitiba, PR" },
};

let buscas: string[];

beforeEach(() => {
  buscas = [];
  vi.stubGlobal("Deno", {
    env: {
      get: (k: string) => (k === "GOOGLE_MAPS_API_KEY" ? "teste" : undefined),
    },
  });
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string | URL, init?: RequestInit) => {
      if (!String(url).includes("places.googleapis.com"))
        return new Response("fora do ar", { status: 404 });
      const { textQuery } = JSON.parse(String(init?.body));
      buscas.push(textQuery);
      return Response.json({
        places: [1, 2, 3].map((n) => ({
          id: `${textQuery}-${n}`,
          displayName: { text: `${textQuery} ${n}` },
        })),
      });
    }),
  );
});

afterEach(() => vi.unstubAllGlobals());

describe("contador de resultados da busca", () => {
  it("grava em results_count quantas empresas a busca trouxe", async () => {
    const { escritas } = await executar({
      config: { keywords: ["padarias"] },
      steps: [COLETA],
    });
    const gravadas = escritas.filter(
      (e) => e.tabela === "scrape_results" && e.op === "insert",
    );
    const fechamento = escritas.find(
      (e) =>
        e.tabela === "scrape_jobs" &&
        e.op === "update" &&
        e.dados.status === "completed",
    );
    expect(gravadas).toHaveLength(3);
    expect(fechamento?.dados.results_count).toBe(3);
  });
});

describe("o que a busca procura", () => {
  it("usa as palavras-chave e a cidade gravadas no passo pelo editor", async () => {
    await executar({
      steps: [
        {
          ...COLETA,
          config: { keywords: "padarias, bares", location: "Curitiba, PR" },
        },
      ],
    });
    expect(buscas).toEqual(["padarias Curitiba, PR", "bares Curitiba, PR"]);
  });

  it("continua aceitando a configuracao geral da tela de criacao", async () => {
    await executar({
      config: { keywords: ["oficinas"] },
      steps: [{ phase: "scrape", label: "Coletar no Google Maps" }],
    });
    expect(buscas).toEqual(["oficinas"]);
  });

  it("sem palavra-chave nao faz busca paga nem cria job", async () => {
    const { resultado, escritas } = await executar({
      steps: [{ id: "1", type: "filter", label: "Selecionar frios" }],
    });
    expect(buscas).toEqual([]);
    expect(escritas.some((e) => e.tabela === "scrape_jobs")).toBe(false);
    expect(resultado.results.scrape).toEqual({
      status: "skipped",
      reason: "sem_palavras_chave",
    });
  });
});
