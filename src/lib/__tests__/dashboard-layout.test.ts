import { describe, expect, it } from "vitest";
import {
  classeDeLargura,
  normalizarLargura,
  ocultosDaOrdem,
  reordenarVisiveis,
  visiveis,
} from "@/lib/dashboard-layout";

const ORDEM = ["a", "b", "c", "d"] as const;
type Id = (typeof ORDEM)[number];

describe("layout do dashboard", () => {
  it("sem ocultos, todos aparecem na ordem salva", () => {
    expect(visiveis([...ORDEM], [])).toEqual(["a", "b", "c", "d"]);
  });

  it("esconde o widget pedido sem perder a ordem dos demais", () => {
    expect(visiveis([...ORDEM], ["b"])).toEqual(["a", "c", "d"]);
    expect(ocultosDaOrdem([...ORDEM], ["b"])).toEqual(["b"]);
  });

  it("reordenar visiveis mantem os ocultos no fim, na ordem original", () => {
    const out = reordenarVisiveis<Id>([...ORDEM], ["c"], 0, 2);
    expect(out).toEqual(["b", "d", "a", "c"]);
  });

  it("indice fora da lista nao muda nada", () => {
    expect(reordenarVisiveis<Id>([...ORDEM], [], -1, 2)).toEqual([...ORDEM]);
    expect(reordenarVisiveis<Id>([...ORDEM], [], 0, 9)).toEqual([...ORDEM]);
  });

  it("arrastar para o mesmo lugar devolve a ordem intacta", () => {
    expect(reordenarVisiveis<Id>([...ORDEM], ["a"], 1, 1)).toEqual([...ORDEM]);
  });

  it("largura ausente ou invalida cai em linha inteira", () => {
    expect(normalizarLargura(undefined)).toBe("full");
    expect(normalizarLargura(null)).toBe("full");
    expect(normalizarLargura("1/3")).toBe("full");
    expect(normalizarLargura("half")).toBe("half");
  });

  it("meia largura ocupa 1 coluna e linha inteira ocupa 2", () => {
    expect(classeDeLargura("half")).toBe("lg:col-span-1");
    expect(classeDeLargura("full")).toBe("lg:col-span-2");
  });
});
