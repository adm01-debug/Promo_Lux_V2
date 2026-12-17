import { describe, expect, it } from "vitest";

import { rotuloDaOperacao } from "../rotuloDaOperacao";

describe("rotuloDaOperacao", () => {
  it("traduz os rótulos gravados pelas edge functions", () => {
    expect(rotuloDaOperacao("reveal")).toBe("Revelação de contato");
    expect(rotuloDaOperacao("decision_makers")).toBe("Decisores (Oráculo)");
    expect(rotuloDaOperacao("search_contacts")).toBe("Busca de contatos");
  });

  it("mostra a chave crua quando o rótulo é novo, em vez de esconder o gasto", () => {
    expect(rotuloDaOperacao("rotulo_novo")).toBe("rotulo_novo");
  });
});
