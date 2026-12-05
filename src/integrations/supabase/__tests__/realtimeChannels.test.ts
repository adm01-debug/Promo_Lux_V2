import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { readdirSync } from "node:fs";
import { join } from "node:path";

/**
 * ADR-004: canal de Realtime sem escopo no nome e tabela publicada sem RLS escopada
 * sao as duas formas de vazar dado entre organizacoes.
 */
function listarFonte(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = join(dir, e.name);
    if (e.isDirectory()) return e.name === "__tests__" ? [] : listarFonte(p);
    return /\.(ts|tsx)$/.test(e.name) ? [p] : [];
  });
}

const CANAIS_DE_EDGE: string[] = [];

describe("ADR-004: canais de Realtime", () => {
  const arquivos = listarFonte(join(process.cwd(), "src"));
  const chamadas = arquivos.flatMap((arq) =>
    readFileSync(arq, "utf8")
      .split("\n")
      .map((linha, i) => ({ arq, num: i + 1, linha }))
      .filter(({ linha }) => /\.channel\(/.test(linha)),
  );

  it("encontra os canais do front", () => {
    expect(chamadas.length).toBeGreaterThan(0);
  });

  it("todo canal carrega o escopo no nome", () => {
    const semEscopo = chamadas
      .filter(({ linha }) => !/`(private:|org:|job-details:)/.test(linha))
      .map(({ arq, num, linha }) => `${arq}:${num} ${linha.trim()}`);
    expect(semEscopo).toEqual([]);
  });

  it("a lista de canais com nome fixo continua curta e explicita", () => {
    const fixos = chamadas
      .filter(({ linha }) => /\.channel\("([^"$]*)"\)/.test(linha))
      .map(({ linha }) => linha.match(/\.channel\("([^"]*)"\)/)![1]);
    expect(fixos.sort()).toEqual([...CANAIS_DE_EDGE].sort());
  });
});
