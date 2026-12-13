import { describe, expect, it } from "vitest";
import {
  EVENTOS_DE_WORKFLOW,
  FILTROS_DE_EVENTO,
  ROTULOS_DE_EVENTO,
  TODOS_OS_VALORES,
  alternarGatilhoNaLista,
  aplicarFiltroNoGatilho,
  gatilhosDoWorkflow,
  rotuloDoGatilho,
} from "../eventos";

describe("gatilhosDoWorkflow", () => {
  it("devolve vazio quando o config não tem triggers", () => {
    expect(gatilhosDoWorkflow(undefined)).toEqual([]);
    expect(gatilhosDoWorkflow({})).toEqual([]);
    expect(gatilhosDoWorkflow({ schedule_minutes: 60 })).toEqual([]);
    expect(gatilhosDoWorkflow({ triggers: "lead_criado" })).toEqual([]);
  });

  it("ignora evento desconhecido e normaliza filtro para texto", () => {
    const gatilhos = gatilhosDoWorkflow({
      triggers: [
        { event: "evento_invalido" },
        { event: "negocio_mudou_estagio", filtro: { stage_kind: "won", prioridade: 3 } },
      ],
    });
    expect(gatilhos).toEqual([
      { event: "negocio_mudou_estagio", filtro: { stage_kind: "won", prioridade: "3" } },
    ]);
  });

  it("mantém a ordem configurada", () => {
    const gatilhos = gatilhosDoWorkflow({
      triggers: [{ event: "sinal_de_intencao" }, { event: "lead_criado", filtro: {} }],
    });
    expect(gatilhos.map((g) => g.event)).toEqual(["sinal_de_intencao", "lead_criado"]);
  });
});

describe("rotuloDoGatilho", () => {
  it("usa o título do evento quando não há filtro", () => {
    expect(rotuloDoGatilho({ event: "lead_criado", filtro: {} })).toBe("Novo lead");
  });

  it("mostra o filtro de estágio quando configurado", () => {
    expect(rotuloDoGatilho({ event: "negocio_mudou_estagio", filtro: { stage_kind: "won" } })).toBe(
      "Negócio mudou de estágio · Só quando ganho",
    );
  });

  it("mostra chave=valor para filtro sem opção conhecida", () => {
    expect(rotuloDoGatilho({ event: "negocio_mudou_estagio", filtro: { stage_kind: "open" } })).toBe(
      "Negócio mudou de estágio · stage_kind = open",
    );
  });
});

describe("tabelas de eventos", () => {
  it("cobre todos os eventos com rótulo", () => {
    for (const evento of EVENTOS_DE_WORKFLOW) {
      expect(ROTULOS_DE_EVENTO[evento].titulo.length).toBeGreaterThan(0);
    }
  });

  it("só oferece filtro para eventos que têm chave conhecida", () => {
    for (const evento of Object.keys(FILTROS_DE_EVENTO)) {
      expect(EVENTOS_DE_WORKFLOW).toContain(evento);
    }
  });
});
describe("alternarGatilhoNaLista", () => {
  it("liga o evento com filtro vazio e desliga sem tocar nos demais", () => {
    const ligado = alternarGatilhoNaLista([{ event: "lead_criado", filtro: {} }], "sinal_de_intencao");
    expect(ligado).toEqual([
      { event: "lead_criado", filtro: {} },
      { event: "sinal_de_intencao", filtro: {} },
    ]);
    expect(alternarGatilhoNaLista(ligado, "lead_criado")).toEqual([
      { event: "sinal_de_intencao", filtro: {} },
    ]);
  });
});

describe("aplicarFiltroNoGatilho", () => {
  it("grava o filtro do evento e volta a casar tudo em 'todos'", () => {
    const comFiltro = aplicarFiltroNoGatilho(
      [{ event: "negocio_mudou_estagio", filtro: {} }],
      "negocio_mudou_estagio",
      "won",
    );
    expect(comFiltro).toEqual([{ event: "negocio_mudou_estagio", filtro: { stage_kind: "won" } }]);
    expect(aplicarFiltroNoGatilho(comFiltro, "negocio_mudou_estagio", TODOS_OS_VALORES)).toEqual([
      { event: "negocio_mudou_estagio", filtro: {} },
    ]);
  });

  it("não altera evento que não tem filtro na UI", () => {
    const gatilhos = [{ event: "lead_criado" as const, filtro: {} }];
    expect(aplicarFiltroNoGatilho(gatilhos, "lead_criado", "won")).toBe(gatilhos);
  });
});
