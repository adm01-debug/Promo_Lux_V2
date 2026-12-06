import { describe, it, expect } from "vitest";
import { timelineColors, timelineIcons } from "./timeline";

// N15: as duas tabelas andam juntas — tipo com icone e sem cor renderiza um
// marcador transparente na timeline, que foi o bug silencioso evitado aqui.
describe("timeline", () => {
  it("todo tipo com icone tem cor", () => {
    for (const tipo of Object.keys(timelineIcons)) {
      expect(timelineColors[tipo], `cor faltando para ${tipo}`).toBeTruthy();
    }
  });

  it("cobre os sete tipos que o banco emite", () => {
    expect(Object.keys(timelineIcons).sort()).toEqual([
      "discovery",
      "engagement",
      "enrichment",
      "outreach",
      "qualification",
      "signal",
      "workflow",
    ]);
  });
});
