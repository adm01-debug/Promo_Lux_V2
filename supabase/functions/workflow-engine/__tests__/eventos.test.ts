import { describe, expect, it } from "vitest";
import {
  EVENTOS_DE_WORKFLOW,
  MAX_GATILHOS,
  gatilhoCasa,
  normalizarGatilhos,
  workflowsGatilhados,
} from "../eventos.ts";

it("normalizarGatilhos devolve vazio sem triggers no config", () => {
  expect(normalizarGatilhos(null)).toEqual([]);
  expect(normalizarGatilhos({})).toEqual([]);
  expect(normalizarGatilhos({ schedule_minutes: 60 })).toEqual([]);
  expect(normalizarGatilhos({ triggers: "lead_criado" })).toEqual([]);
});

it("normalizarGatilhos descarta evento desconhecido e filtro malformado vira {}", () => {
  const gatilhos = normalizarGatilhos({
    triggers: [
      { event: "evento_que_nao_existe" },
      { event: "lead_criado", filtro: "nao-e-objeto" },
      { event: "negocio_mudou_estagio", filtro: { stage_kind: "won", ignorar: null } },
    ],
  });
  expect(gatilhos).toEqual([
    { event: "lead_criado", filtro: {} },
    { event: "negocio_mudou_estagio", filtro: { stage_kind: "won" } },
  ]);
});

it("normalizarGatilhos deduplica e respeita o teto", () => {
  const repetidos = normalizarGatilhos({
    triggers: [
      { event: "lead_criado", filtro: {} },
      { event: "lead_criado", filtro: {} },
    ],
  });
  expect(repetidos.length).toEqual(1);

  const muitos = normalizarGatilhos({
    triggers: Array.from({ length: MAX_GATILHOS + 5 }, (_, i) => ({
      event: "lead_criado",
      filtro: { origem: `fonte-${i}` },
    })),
  });
  expect(muitos.length).toEqual(MAX_GATILHOS);
});

it("gatilhoCasa: filtro vazio casa, filtro com chave exige valor igual", () => {
  expect(gatilhoCasa({ event: "lead_criado", filtro: {} }, {})).toEqual(true);
  expect(
    gatilhoCasa({ event: "negocio_mudou_estagio", filtro: { stage_kind: "won" } }, { stage_kind: "won" }),
  ).toEqual(true);
  expect(
    gatilhoCasa({ event: "negocio_mudou_estagio", filtro: { stage_kind: "won" } }, { stage_kind: "lost" }),
  ).toEqual(false);
  expect(
    gatilhoCasa({ event: "negocio_mudou_estagio", filtro: { stage_kind: "won" } }, {}),
  ).toEqual(false);
  // Contexto do banco pode chegar como numero/booleano: compara como texto.
  expect(
    gatilhoCasa({ event: "lead_criado", filtro: { prioridade: "3" } }, { prioridade: 3 }),
  ).toEqual(true);
});

type Linha = {
  id: string;
  organization_id: string;
  status: string;
  config: unknown;
};

/** Imita o encadeamento pos-filtro do Supabase, que e "thenable". */
function clienteFalso(linhas: Linha[]) {
  const cliente = {
    from: () => {
      const filtros = new Map<string, unknown>();
      const encadeavel: Record<string, unknown> = {
        select: () => encadeavel,
        eq: (coluna: string, valor: unknown) => {
          filtros.set(coluna, valor);
          return encadeavel;
        },
        is: (coluna: string, valor: unknown) => {
          filtros.set(`${coluna}__is`, valor);
          return encadeavel;
        },
        order: () => encadeavel,
        then: (resolver: (r: { data: Linha[]; error: null }) => unknown) =>
          Promise.resolve(
            resolver({
              data: linhas.filter((linha) =>
                [...filtros.entries()].every(([chave, valor]) =>
                  chave.endsWith("__is")
                    ? true
                    : linha[chave as keyof Linha] === valor,
                ),
              ),
              error: null,
            }),
          ),
      };
      return encadeavel;
    },
  };
  return cliente;
}

it("workflowsGatilhados seleciona apenas workflows ativos com gatilho do evento", async () => {
  const cliente = clienteFalso([
    { id: "wf-1", organization_id: "org-1", status: "active", config: { triggers: [{ event: "lead_criado" }] } },
    {
      id: "wf-2",
      organization_id: "org-1",
      status: "active",
      config: { triggers: [{ event: "negocio_mudou_estagio", filtro: { stage_kind: "won" } }] },
    },
    { id: "wf-3", organization_id: "org-1", status: "active", config: { schedule_minutes: 60 } },
    { id: "wf-4", organization_id: "org-2", status: "active", config: { triggers: [{ event: "negocio_mudou_estagio" }] } },
    { id: "wf-5", organization_id: "org-1", status: "paused", config: { triggers: [{ event: "negocio_mudou_estagio" }] } },
  ]);

  const casados = await workflowsGatilhados(cliente as never, "org-1", "negocio_mudou_estagio", {
    stage_kind: "won",
  });
  expect(casados.map((w) => w.id)).toEqual(["wf-2"]);
});

it("EVENTOS_DE_WORKFLOW cobre os tres eventos combinados com a UI", () => {
  expect(EVENTOS_DE_WORKFLOW.length).toEqual(3);
  expect([...EVENTOS_DE_WORKFLOW]).toEqual([
    "lead_criado",
    "negocio_mudou_estagio",
    "sinal_de_intencao",
  ]);
});