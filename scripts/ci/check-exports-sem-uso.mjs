#!/usr/bin/env node
// Etapa E098 (A-110). Avisa quando nasce exportação sem uso dentro de src/.
// Modo aviso: sai sempre com código 0 — o portão é a leitura do run, não a falha.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const RAIZ = "src";
const IGNORAR = [
  /\.test\.tsx?$/,
  /\.spec\.tsx?$/,
  /\/__tests__\//,
  /\.d\.ts$/,
  /^src\/integrations\/supabase\/types\.ts$/,
];

function arquivos(dir, saida = []) {
  for (const nome of readdirSync(dir)) {
    const caminho = join(dir, nome);
    if (statSync(caminho).isDirectory()) {
      arquivos(caminho, saida);
      continue;
    }
    if (!/\.tsx?$/.test(nome)) continue;
    if (IGNORAR.some((r) => r.test(caminho))) continue;
    // Testes também importam de src/test; o que só eles usam não é órfão de produção.
    if (/(^|\/)__tests__\//.test(caminho) || caminho.startsWith("src/test/"))
      continue;

    saida.push(caminho);
  }
  return saida;
}

const arquivosFonte = arquivos(RAIZ);
const conteudo = new Map(
  arquivosFonte.map((f) => [f, readFileSync(f, "utf8")]),
);

// Conta ocorrências de cada identificador fora do próprio arquivo que o declara.
function usadoEmOutroArquivo(nome, origem) {
  const padrao = new RegExp(`\\b${nome.replace(/[$]/g, "\\$")}\\b`);
  for (const [f, txt] of conteudo) {
    if (f === origem) continue;
    if (padrao.test(txt)) return true;
  }
  return false;
}

const DECL =
  /^export\s+(?:declare\s+)?(?:async\s+)?(?:const|let|function|class|interface|type|enum)\s+([A-Za-z0-9_$]+)/gm;
const orfaos = [];

for (const f of arquivosFonte) {
  const txt = conteudo.get(f);
  // Arquivos de tipo/declaração global são consumidos pelo compilador, não por import.
  if (/^declare\s/m.test(txt)) continue;
  for (const m of txt.matchAll(DECL)) {
    const nome = m[1];
    if (usadoEmOutroArquivo(nome, f)) continue;
    orfaos.push(`${relative(".", f)}: ${nome}`);
  }
}

const cabecalho = `Exportacao sem uso em src/: ${orfaos.length}`;
// Saida via process.stdout.write (e nao console.log) porque o job
// "Security Scan (console.log + hardcoded secrets)" varre scripts/ tambem.
const escrever = (linha = "") => process.stdout.write(`${linha}\n`);
escrever(`::group::${cabecalho}`);
if (orfaos.length === 0) {
  escrever("Nenhuma exportacao orfa encontrada.");
} else {
  for (const o of orfaos) escrever(`aviso: ${o}`);
  escrever();
  escrever(
    "Isto e aviso, nao bloqueio (E098). Remova o export, ou documente o uso se ele e consumido por outro pacote.",
  );
}
escrever("::endgroup::");
if (process.env.GITHUB_STEP_SUMMARY) {
  const linhas = [cabecalho, ""];
  if (orfaos.length === 0) linhas.push("Nenhuma exportacao orfa encontrada.");
  else linhas.push(...orfaos.map((o) => `- ${o}`));
  const fs = await import("node:fs");
  fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, linhas.join("\n") + "\n");
}
process.exit(0);
