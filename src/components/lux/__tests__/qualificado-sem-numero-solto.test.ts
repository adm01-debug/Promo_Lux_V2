import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, it, expect } from "vitest";
import {
  isQualifiedScore,
  QUALIFIED_SCORE_THRESHOLD,
  formatScore,
} from "../company-filters-utils";

/**
 * E167 (Q04-J4) — a nota minima de lead qualificado tem uma fonte so.
 *
 * O limite existe em tres lugares que precisam concordar: o banco
 * (`get_dashboard_stats` e `ipc_qualified_threshold`), esta constante do front e
 * as telas. Quando o front usava 70 e o banco usava 75, a mesma empresa aparecia
 * qualificada no mapa e desqualificada no relatorio.
 */

describe("isQualifiedScore — nota minima de lead qualificado", () => {
  it("aceita exatamente o limite", () => {
    expect(isQualifiedScore(QUALIFIED_SCORE_THRESHOLD)).toBe(true);
  });

  it("recusa um ponto abaixo do limite", () => {
    expect(isQualifiedScore(QUALIFIED_SCORE_THRESHOLD - 1)).toBe(false);
  });

  it("nota ausente nao e qualificada", () => {
    expect(isQualifiedScore(null)).toBe(false);
    expect(isQualifiedScore(undefined)).toBe(false);
  });

  it("nota cheia e qualificada", () => {
    expect(isQualifiedScore(100)).toBe(true);
  });

  it("formatScore mostra a nota sobre 100", () => {
    expect(formatScore(60)).toBe("60/100");
    expect(formatScore(null)).toBe("0/100");
  });
});

describe("o front nao inventa um limite proprio (E167)", () => {
  const raiz = resolve(__dirname, "../../../..");

  const arquivos = [
    "src/components/lux/map/MapMarkerIcons.tsx",
    "src/components/lux/map/popupEmpresa.ts",
    "src/components/lux/automations/CompanyAutomationTable.tsx",
    "src/hooks/useWeeklyPerformance.ts",
  ];

  it.each(arquivos)("%s usa isQualifiedScore em vez de comparar com um numero", (caminho) => {
    const fonte = readFileSync(resolve(raiz, caminho), "utf8");
    // Um `ipc_score >= 70` escrito na mao volta a divergir do banco um dia.
    expect(fonte).not.toMatch(/ipc_score\s*(>=|>)\s*\d/);
  });

  it("as telas do mapa e da tabela importam a funcao compartilhada", () => {
    for (const caminho of [
      "src/components/lux/map/MapMarkerIcons.tsx",
      "src/components/lux/map/popupEmpresa.ts",
    ]) {
      const fonte = readFileSync(resolve(raiz, caminho), "utf8");
      expect(fonte).toContain("isQualifiedScore");
    }
    const tabela = readFileSync(
      resolve(raiz, "src/components/lux/automations/CompanyAutomationTable.tsx"),
      "utf8",
    );
    expect(tabela).toContain("isQualifiedScore");
  });
});


/**
 * Duas abas abertas na tela de perfil ideal (E167, Q04-J4 item 5).
 *
 * Sem o gatilho do banco, a sequencia "aba A desativa os outros e ativa o seu;
 * aba B desativa os outros e ativa o seu" deixa DOIS ativos quando as duas
 * escritas se cruzam. A decisao e: o banco serializa, a ultima escrita vence, e
 * quem perdeu recebe aviso ao recarregar em vez de achar que a troca pegou.
 */
describe("troca de perfil com duas abas abertas", () => {
  const fonte = readFileSync(resolve(__dirname, "../../../../src/hooks/useICPConfig.ts"), "utf8");
  // O comentario da etapa 194 cita o codigo antigo (`.neq("id", id)`), entao a
  // busca vale so para o codigo executavel.
  const codigo = fonte
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .split("\n")
    .filter((l) => !l.trim().startsWith("//"))
    .join("\n");

  it("a troca e uma escrita so, nao desativar-todos e depois ativar", () => {
    // O padrao antigo (duas chamadas) e o que produzia dois ativos.
    expect(codigo).not.toMatch(/\.neq\(["']id["']/);
    expect(codigo).toMatch(/update\(\{ is_active: true \}\)/);
  });

  it("quem perdeu a corrida ve o aviso, nao um falso sucesso", () => {
    // O aviso de erro do ativar precisa existir e carregar a mensagem do banco.
    expect(fonte).toMatch(/Erro ao ativar/);
    expect(fonte).toMatch(/variant: ["']destructive["']/);
  });

  it("a gravacao sem permissao nao passa por sucesso silencioso", () => {
    expect(fonte).toContain("exigirLinhaGravada");
  });
});
