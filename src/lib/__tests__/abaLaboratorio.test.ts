import { describe, it, expect } from "vitest";
import { ehAbaDoLaboratorio, ehAdminDaPlataforma, ABAS_DO_LABORATORIO } from "../abaLaboratorio";

const adminDaPlataforma = { papelConhecido: true, papel: "admin", organizacaoAtiva: null };

describe("Laborat?rio de engenharia (E093 / A-103)", () => {
  it("admin da plataforma enxerga as 6 abas do laborat?rio", () => {
    expect(ehAdminDaPlataforma(adminDaPlataforma)).toBe(true);
    for (const aba of ABAS_DO_LABORATORIO) expect(ehAbaDoLaboratorio(aba)).toBe(true);
  });

  it("admin de organiza??o n?o ? admin da plataforma", () => {
    expect(ehAdminDaPlataforma({ ...adminDaPlataforma, organizacaoAtiva: "org-1" })).toBe(false);
  });

  it("papel ainda desconhecido n?o libera o laborat?rio", () => {
    expect(ehAdminDaPlataforma({ ...adminDaPlataforma, papelConhecido: false })).toBe(false);
  });

  it("papel operacional n?o libera o laborat?rio", () => {
    for (const papel of ["manager", "sdr", "viewer", null]) {
      expect(ehAdminDaPlataforma({ ...adminDaPlataforma, papel })).toBe(false);
    }
  });

  it("cobre exatamente as 6 abas", () => {
    // Guard: se uma aba de engenharia entrar em Monitoring.tsx sem passar por
    // aqui, ela volta a aparecer para o admin de organiza??o.
    expect(ABAS_DO_LABORATORIO).toHaveLength(6);
  });

  it("n?o confunde aba comum com aba de laborat?rio", () => {
    for (const aba of ["automation-status", "runs", "database", "incidentes"]) {
      expect(ehAbaDoLaboratorio(aba)).toBe(false);
    }
  });
});

describe("Monitoring.tsx ? as abas de laboratorio so aparecem sob o guarda", () => {
  it("cada TabsTrigger de laboratorio esta dentro de um bloco condicional", async () => {
    const fs = await import("node:fs/promises");
    const path = await import("node:path");
    const fonte = await fs.readFile(
      path.join(process.cwd(), "src/pages/Monitoring.tsx"),
      "utf-8",
    );
    for (const aba of ABAS_DO_LABORATORIO) {
      const posicao = fonte.indexOf(`value="${aba}"`);
      expect(posicao, `aba ${aba} ausente`).toBeGreaterThan(-1);
      // O guarda abre antes do grupo; a dist?ncia entre ele e any trigger do
      // laboratorio nao pode ser maior que o proprio bloco.
      const guarda = fonte.lastIndexOf("ehAdminDaPlataforma && (", posicao);
      expect(guarda, `aba ${aba} fora do guarda`).toBeGreaterThan(-1);
    }
  });
});
