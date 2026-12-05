import { describe, it, expect } from "vitest";
import {
  normalizarTags,
  comoOpcional,
} from "../stakeholders/stakeholder-form-utils";

describe("normalizarTags", () => {
  it("tira espaços e o cerquilha inicial", () => {
    expect(normalizarTags(["  #decisor  ", "indicado"])).toEqual([
      "decisor",
      "indicado",
    ]);
  });

  it("descarta repetidas ignorando maiúscula e minúscula", () => {
    expect(normalizarTags(["VIP", "vip", "Vip "])).toEqual(["VIP"]);
  });

  it("descarta vazias", () => {
    expect(normalizarTags(["", "   ", "#"])).toEqual([]);
  });

  it("limita a 20 tags", () => {
    const muitas = Array.from({ length: 30 }, (_, i) => `t${i}`);
    expect(normalizarTags(muitas)).toHaveLength(20);
  });
});

describe("comoOpcional", () => {
  it("converte campo em branco em null para não gravar string vazia", () => {
    expect(comoOpcional("   ")).toBeNull();
    expect(comoOpcional("")).toBeNull();
  });

  it("preserva e apara o conteúdo preenchido", () => {
    expect(comoOpcional("  Diretor  ")).toBe("Diretor");
  });
});
