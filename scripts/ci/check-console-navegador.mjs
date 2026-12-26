#!/usr/bin/env node
/**
 * Guard E197 (achado I07-11): console.warn/error direto no codigo do navegador.
 *
 * O ADR-006 manda o detalhe tecnico aparecer no console SO em desenvolvimento.
 * Em producao ele vai para a edge `error-report`. Por isso, fora de teste,
 * `src/**` nao pode chamar `console.warn`/`console.error` direto -- tem de
 * passar por `registrarAviso` (src/lib/registrarAviso.ts).
 *
 * Saida sempre 0 (aviso), como o guard de exportacao sem uso (E098): o achado
 * aparece no log da CI sem travar PR alheia por heranca.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const RAIZ = "src";
const EXT = /\.(ts|tsx)$/;

// `src/test/setup.ts` instala o filtro de console da suite: e o unico que
// pode tocar o console cru. `registrarAviso.ts` e o auxiliar em si.
const EXCECOES = new Set([
  "src/test/setup.ts",
  "src/lib/registrarAviso.ts",
  "src/main.tsx", // handlers globais: `if (import.meta.env.DEV)` na propria linha
]);

const PADRAO = /console\.(warn|error)\s*\(/;

function arquivos(dir) {
  const saida = [];
  for (const nome of readdirSync(dir)) {
    const caminho = join(dir, nome);
    if (statSync(caminho).isDirectory()) {
      if (nome === "__tests__" || nome === "node_modules") continue;
      saida.push(...arquivos(caminho));
    } else if (EXT.test(nome) && !/\.(test|spec)\./.test(nome)) {
      saida.push(caminho);
    }
  }
  return saida;
}

const achados = [];
for (const caminho of arquivos(RAIZ)) {
  const rel = relative(".", caminho).split("\\").join("/");
  if (EXCECOES.has(rel)) continue;
  const linhas = readFileSync(caminho, "utf8").split("\n");
  linhas.forEach((linha, i) => {
    if (/^\s*(\/\/|\*)/.test(linha)) return;
    if (PADRAO.test(linha)) achados.push(`${rel}:${i + 1}: ${linha.trim()}`);
  });
}

if (achados.length === 0) {
  console.log("OK: nenhum console.warn/error direto em src (E197).");
} else {
  console.log(
    `Aviso (E197): ${achados.length} console.warn/error direto em src.`,
  );
  console.log(
    "Use registrarAviso(escopo, mensagem, contexto) de @/lib/registrarAviso.\n",
  );
  for (const a of achados) console.log(a);
}
process.exit(0);
