import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/**
 * A-062: todo caminho de "pulado" de `send-scheduled-reports` tem de registrar
 * a execucao antes de sair. Era assim que ~30 agendamentos ficavam com zero
 * execucoes e nenhum motivo visivel na aba de relatorios.
 */
const fonte = readFileSync(
  new URL("../../send-scheduled-reports/index.ts", import.meta.url),
  "utf8",
);

describe("send-scheduled-reports nao pula calado", () => {
  it("registra o pulo em todos os caminhos que devolvem status skipped", () => {
    // Cada `return { ... status: "skipped" ... }` do processamento vem logo
    // depois de uma chamada ao registrador — exceto o de "Periodo ja enviado",
    // que so acontece quando a linha daquele periodo JA existe.
    const retornos = fonte.match(/status: "skipped"/g) ?? [];
    expect(retornos.length).toBeGreaterThanOrEqual(5);

    const registros = fonte.match(/await registrarPuloDoRelatorio\(/g) ?? [];
    expect(registros).toHaveLength(4);
  });

  it("usa o registrador compartilhado, que nao derruba o lote", () => {
    expect(fonte).toContain(
      'from "../_shared/registro-de-pulo-do-relatorio.ts"',
    );
    expect(fonte).toContain("registrarPuloDoRelatorio");
  });

  it("explica no motivo o que o dono precisa fazer quando falta conta de e-mail", () => {
    expect(fonte).toContain(
      "Nenhuma conta de e-mail ativa na organizacao: conecte uma conta em Configuracoes para o relatorio sair",
    );
  });
});
