#!/usr/bin/env node
/**
 * Guarda da E197 / I07-11: o navegador nao entrega mensagem tecnica ao cliente.
 *
 * O ADR-006 manda que `console.warn`/`console.error` em `src/` existam so em
 * desenvolvimento. O modo correto e usar `@/lib/registrarDiagnostico`
 * (`avisarDiagnostico` / `registrarDiagnostico`), que cala o console em
 * producao e manda o erro para a edge `error-report`.
 *
 * Excecoes (listadas abaixo, com motivo):
 *   - src/lib/registrarDiagnostico.ts  — o proprio auxiliar
 *   - src/lib/validarEnv.ts            — erro de configuracao ANTES do app subir;
 *                                        o usuario precisa da pista na tela
 *   - src/lib/reportarErro.ts          — camada de envio, ja silenciosa
 *   - src/components/lux/ErrorBoundary.tsx
 *   - src/components/lux/lusha/OracleV2ErrorBoundary.tsx
 *                                      — o React exige que se registre no console
 *                                        para a stack aparecer no overlay de dev;
 *                                        em producao o ErrorBoundary ja mostra tela
 *                                        amigavel e o erro vai para `reportarErro`
 *   - src/test/**                      — infraestrutura de teste
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";

const RAIZ = process.cwd();
const DIR_SRC = join(RAIZ, "src");

// E197: depois de converter validarEnv e os dois ErrorBoundary, o auxiliar e o
// unico ponto que toca o console. A lista so existe para nao reprovar o proprio
// auxiliar; qualquer excecao nova exige justificativa aqui.
const EXCECOES = new Set([
  "src/lib/registrarDiagnostico.ts",
]);

const IGNORAR_PASTAS = new Set([
  "__tests__",
  "test",
  "tests",
  "node_modules",
]);

const ALVO = /\bconsole\.(warn|error)\(/;

function listar(dir) {
  const saida = [];
  for (const nome of readdirSync(dir)) {
    if (IGNORAR_PASTAS.has(nome)) continue;
    const caminho = join(dir, nome);
    if (statSync(caminho).isDirectory()) {
      saida.push(...listar(caminho));
      continue;
    }
    if (!/\.(ts|tsx)$/.test(nome)) continue;
    if (/\.(test|spec)\.(ts|tsx)$/.test(nome) || /\.test-d\.ts$/.test(nome)) continue;
    saida.push(caminho);
  }
  return saida;
}

const rel = (p) => relative(RAIZ, p).split(sep).join("/");

const violacoes = [];
for (const arquivo of listar(DIR_SRC)) {
  const caminho = rel(arquivo);
  if (EXCECOES.has(caminho)) continue;
  const linhas = readFileSync(arquivo, "utf8").split(/\r?\n/);
  linhas.forEach((linha, indice) => {
    if (!ALVO.test(linha)) return;
    // comentario de linha inteira nao conta
    if (/^\s*(\/\/|\*|\/\*)/.test(linha)) return;
    violacoes.push(`${caminho}:${indice + 1}: ${linha.trim()}`);
  });
}

if (violacoes.length > 0) {
  console.error("::error::console.warn/console.error em src/ fora do auxiliar (viola ADR-006 / E197):");
  for (const v of violacoes) console.error(v);
  console.error("");
  console.error("Use avisarDiagnostico(...) ou registrarDiagnostico(...) de @/lib/registrarDiagnostico.");
  console.error("Se for excecao legitima, acrescente o arquivo em EXCECOES neste script com o motivo.");
  process.exit(1);
}

console.log(`✅ Nenhum console.warn/console.error solto em src/ (${EXCECOES.size} excecoes listadas).`);