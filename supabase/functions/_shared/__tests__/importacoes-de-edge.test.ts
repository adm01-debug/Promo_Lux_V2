import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";

/**
 * GUARDA DAS IMPORTAÇÕES DAS EDGE FUNCTIONS (A-080).
 *
 * Duas coisas diferentes:
 *
 *  1. SUBCAMINHO EM VERSÃO FLUTUANTE — o achado original era
 *     `npm:@supabase/supabase-js@2.49.4/cors`: um subcaminho que o pacote não
 *     publica. Some numa release qualquer e a function para de subir. Já não
 *     existe no repo; esta guarda impede que volte.
 *
 *  2. VERSÃO FLUTUANTE (`@2`) — hoje são 59 importações assim: a cada deploy
 *     elas pegam a 2.x mais nova que existir. Fixar todas é mudança de versão
 *     em toda edge function, sem Deno nesta máquina para testar, então é
 *     decisão do dono (está registrado na auditoria). O que dá para garantir
 *     aqui é que o número não cresça.
 */
const raiz = path.resolve(__dirname, "../../");
const LIMITE_DE_FLUTUANTES = 59; // medido em 2026-12-17

function arquivosDeFuncao(): string[] {
  const achados: string[] = [];
  const andar = (dir: string) => {
    for (const nome of fs.readdirSync(dir)) {
      const completo = path.join(dir, nome);
      if (fs.statSync(completo).isDirectory()) {
        if (nome === "__tests__" || nome === "node_modules") continue;
        andar(completo);
      } else if (nome.endsWith(".ts") && !nome.endsWith(".test.ts")) {
        achados.push(completo);
      }
    }
  };
  andar(raiz);
  return achados;
}

/** Só as linhas de `import`: o subcaminho antigo é citado em comentário. */
function linhasDeImport(texto: string): string {
  return texto
    .split("\n")
    .filter((l) => /^\s*(import|export)\b.*from\s*["']/.test(l) || /^\s*import\s*["']/.test(l))
    .join("\n");
}

const fontes = arquivosDeFuncao().map((a) => ({
  arquivo: path.relative(raiz, a),
  texto: linhasDeImport(fs.readFileSync(a, "utf8")),
}));

describe("importações das edge functions (A-080)", () => {
  it("ninguém importa subcaminho de uma versão flutuante", () => {
    const suspeitos: string[] = [];
    for (const { arquivo, texto } of fontes) {
      for (const m of texto.matchAll(/@supabase\/supabase-js@(\d+)\/([A-Za-z0-9._/-]+)/g)) {
        suspeitos.push(`${arquivo}: @${m[1]}/${m[2]}`);
      }
    }
    expect(suspeitos).toEqual([]);
  });

  it("o número de importações com versão flutuante não cresce", () => {
    const flutuantes: string[] = [];
    for (const { arquivo, texto } of fontes) {
      for (const _ of texto.matchAll(/@supabase\/supabase-js@\d+(?![.\d])/g)) {
        flutuantes.push(arquivo);
      }
    }
    expect(flutuantes.length).toBeLessThanOrEqual(LIMITE_DE_FLUTUANTES);
  });
});
