import { describe, expect, it } from "vitest";
import { montarFunilDeEstagios, totaisDoFunil, type EtapaParaFunil } from "@/lib/pipeline-funnel";

const ETAPAS: EtapaParaFunil[] = [
  { id: "s1", name: "Lead", position: 0, color: "#111", probability: 10 },
  { id: "s2", name: "Qualificado", position: 1, color: "#222", probability: 25 },
  { id: "s3", name: "Proposta", position: 2, color: "#333", probability: 50 },
  { id: "s4", name: "Ganho", position: 3, color: "#444", probability: 100, type: "won" },
];

describe("funil por etapa do pipeline", () => {
  it("ordena pelas posicoes das etapas e conta os negocios", () => {
    const out = montarFunilDeEstagios(ETAPAS, [
      { stage_id: "s3", value: 1000 },
      { stage_id: "s1", value: 0 },
      { stage_id: "s1", value: 500 },
    ]);
    expect(out.map((l) => l.nome)).toEqual(["Lead", "Qualificado", "Proposta", "Ganho"]);
    expect(out[0]).toMatchObject({ negocios: 2, valor: 500 });
    expect(out[2]).toMatchObject({ negocios: 1, valor: 1000 });
    expect(out[1].negocios).toBe(0);
  });

  it("agrupa etapas duplicadas na mesma posicao", () => {
    const dup = [...ETAPAS, { id: "s1b", name: "Lead", position: 0, probability: 10 }];
    const out = montarFunilDeEstagios(dup, [
      { stage_id: "s1", value: 100 },
      { stage_id: "s1b", value: 200 },
    ]);
    expect(out).toHaveLength(4);
    expect(out[0]).toMatchObject({ nome: "Lead", negocios: 2, valor: 300 });
  });

  it("negocio sem etapa conhecida vira linha 'Sem etapa' no fim", () => {
    const out = montarFunilDeEstagios(ETAPAS, [
      { stage_id: null, value: 50 },
      { stage_id: "etapa-inexistente", value: 25 },
    ]);
    const ultima = out[out.length - 1];
    expect(ultima).toMatchObject({ nome: "Sem etapa", negocios: 2, valor: 75 });
  });

  it("pct usa o total de negocios, nao so os classificados", () => {
    const out = montarFunilDeEstagios(ETAPAS, [
      { stage_id: "s1", value: 0 },
      { stage_id: null, value: 0 },
    ]);
    expect(out[0].pct).toBe(50);
    expect(out[out.length - 1].pct).toBe(50);
  });

  it("valores nulos contam como zero e nao quebram a soma", () => {
    const out = montarFunilDeEstagios(ETAPAS, [
      { stage_id: "s1", value: null },
      { stage_id: "s1", value: 300 },
    ]);
    expect(out[0]).toMatchObject({ negocios: 2, valor: 300 });
    expect(totaisDoFunil(out)).toEqual({ negocios: 2, valor: 300 });
  });
});
