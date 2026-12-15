import { describe, it, expect } from "vitest";
import { conversaoPorEtapa, formatarTaxaEtapa } from "./taxaPorEtapa";

const funil = [
  { name: "Prospects", value: 1000 },
  { name: "Enviados", value: 800 },
  { name: "Abertos", value: 320 },
  { name: "Reuniões", value: 16 },
];

describe("conversao entre etapas do funil (F21)", () => {
  it("calcula a taxa de cada transicao, nao o acumulado", () => {
    const taxas = conversaoPorEtapa(funil);
    expect(taxas).toHaveLength(3);
    expect(taxas[0]).toEqual({ de: "Prospects", para: "Enviados", taxa: 80 });
    expect(taxas[1]).toEqual({ de: "Enviados", para: "Abertos", taxa: 40 });
    expect(taxas[2]).toEqual({ de: "Abertos", para: "Reuniões", taxa: 5 });
  });

  it("arredonda para uma casa decimal", () => {
    const taxas = conversaoPorEtapa([
      { name: "A", value: 3 },
      { name: "B", value: 1 },
    ]);
    expect(taxas[0].taxa).toBe(33.3);
  });

  it("devolve null quando a etapa anterior esta zerada", () => {
    const taxas = conversaoPorEtapa([
      { name: "A", value: 0 },
      { name: "B", value: 0 },
    ]);
    expect(taxas[0].taxa).toBeNull();
  });

  it("nao inventa transicao com uma etapa so", () => {
    expect(conversaoPorEtapa([{ name: "A", value: 10 }])).toEqual([]);
  });

  it("formata com virgula e travessao", () => {
    expect(formatarTaxaEtapa(33.3)).toBe("33,3%");
    expect(formatarTaxaEtapa(null)).toBe("—");
  });
});
