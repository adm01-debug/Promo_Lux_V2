#!/usr/bin/env node

/**
 * Guarda: todo teste escrito com `Deno.test(` dentro de `supabase/functions/`
 * precisa ser executado pelo vitest. Um teste que ninguem roda nao barra erro.
 *
 * A fonte de verdade e o `include` do project "edge" do vitest.config.ts, lido
 * em tempo de execucao: se alguem afrouxar o include, a guarda acompanha em vez
 * de divergir. `rls-tests` fica de fora por decisao do plano (bate numa URL
 * real, nao entra no vitest).
 */

import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const RAIZ_DAS_FUNCOES = "supabase/functions";
const PROJECT_EDGE = "edge";
const FORA_DO_ESCOPO = ["rls-tests"];

export function lerIncludeDoEdge(configTexto) {
  const posicao = configTexto.indexOf(`name: "${PROJECT_EDGE}"`);
  if (posicao === -1) throw new Error(`project "${PROJECT_EDGE}" nao encontrado no vitest.config.ts`);

  const include = configTexto.slice(posicao).match(/include\s*:\s*\[([^\]]*)\]/u);
  if (include === null) throw new Error(`project "${PROJECT_EDGE}" sem include`);

  return [...include[1].matchAll(/["'`]([^"'`]+)["'`]/gu)].map((m) => m[1]);
}

/** Converte um padrao de include do vitest (glob simples) em expressao regular. */
export function padraoParaRegExp(padrao) {
  let saida = "";
  for (let i = 0; i < padrao.length; i += 1) {
    const c = padrao[i];
    if (c === "*" && padrao[i + 1] === "*") {
      saida += "\u0000QUALQUER\u0000";
      i += 1;
      if (padrao[i + 1] === "/") {
        saida += "/?";
        i += 1;
      }
      continue;
    }
    if (c === "*") {
      saida += "[^/]*";
      continue;
    }
    saida += c.replace(/[.+?^${}()|[\]\\]/gu, "\\$&");
  }
  return new RegExp(`^${saida.replace(/\u0000QUALQUER\u0000/gu, "(?:[^/]+/)*")}$`, "u");
}

export function listarArquivos(raiz) {
  const arquivos = [];
  const pilha = [raiz];
  while (pilha.length > 0) {
    const atual = pilha.pop();
    for (const entrada of readdirSync(atual)) {
      const completo = path.join(atual, entrada);
      if (statSync(completo).isDirectory()) pilha.push(completo);
      else if (completo.endsWith(".ts")) arquivos.push(completo.split(path.sep).join("/"));
    }
  }
  return arquivos;
}

export function auditar({ arquivos, includes, lerArquivo }) {
  // Arquivo pode vir absoluto (main passa root + join) ou relativo (testes).
  // Sem normalizar, o filtro de escopo descarta tudo em silencio e a guarda
  // aprova qualquer coisa.
  const relativo = (arquivo) => {
    const normalizado = arquivo.split(path.sep).join("/");
    const marca = `/${RAIZ_DAS_FUNCOES}/`;
    const posicao = normalizado.indexOf(marca);
    return posicao === -1 ? normalizado : `${RAIZ_DAS_FUNCOES}/${normalizado.slice(posicao + marca.length)}`;
  };

  const foraDoEscopo = (arquivo) =>
    !arquivo.startsWith(`${RAIZ_DAS_FUNCOES}/`) ||
    FORA_DO_ESCOPO.some((pasta) => arquivo.startsWith(`${RAIZ_DAS_FUNCOES}/${pasta}/`));

  const regras = includes.map(padraoParaRegExp);
  const problemas = [];

  for (const bruto of arquivos) {
    const arquivo = relativo(bruto);
    if (foraDoEscopo(arquivo)) continue;
    if (!lerArquivo(arquivo).includes("Deno.test(")) continue;
    if (regras.some((regra) => regra.test(arquivo))) continue;
    problemas.push(arquivo);
  }

  return problemas.sort();
}

function main() {
  // Um caminho posicional opcional; flags (--check) nao podem virar raiz, senao
  // a guarda le o diretorio errado e passa sem inspecionar nada.
  const posicionais = process.argv.slice(2).filter((arg) => !arg.startsWith("-"));
  const root = path.resolve(posicionais[0] ?? process.cwd());
  const config = readFileSync(path.join(root, "vitest.config.ts"), "utf8");
  const includes = lerIncludeDoEdge(config);

  const raizDasFuncoes = path.join(root, RAIZ_DAS_FUNCOES);
  // auditar compara caminhos relativos a raiz; aqui viram relativos de novo.
  const arquivos = listarArquivos(raizDasFuncoes).map((absoluto) =>
    absoluto.slice(root.length + 1).split(path.sep).join("/"),
  );

  const problemas = auditar({
    includes,
    arquivos,
    lerArquivo: (arquivo) => readFileSync(path.join(root, arquivo), "utf8"),
  });

  if (problemas.length === 0) {
    console.log(`OK: todo teste com Deno.test fora de rls-tests casa com o include do project ${PROJECT_EDGE}.`);
    return;
  }
  console.error(`FALHOU: ${problemas.length} teste(s) com Deno.test() que o vitest nao executa.`);
  console.error(`Mova para __tests__/ e termine com .test.ts (include: ${includes.join(", ")}).`);
  for (const arquivo of problemas) console.error(`  - ${arquivo}`);
  process.exitCode = 1;
}

// `import.meta.main` so existe no Node >= 24.2; o fallback resolve o argv
// porque `node scripts/...` passa caminho relativo e `import.meta.url` e absoluto.
const executadoDiretamente =
  import.meta.main ?? (process.argv[1] ? import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href : false);

if (executadoDiretamente) main();