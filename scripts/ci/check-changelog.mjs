#!/usr/bin/env node
// Regra unica do CHANGELOG (CONTRIBUTING.md). Roda no CI em PR.
// Reprova quando a PR mexe em codigo/configuracao e nao toca no ## [Unreleased].
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";

const BASE = process.env.CHANGELOG_BASE || "origin/main";
const ALVO = /^(src\/|supabase\/(functions|migrations)\/|scripts\/)/;
const IGNORA = /\.(md|test\.[jt]sx?|spec\.[jt]sx?)$|^scripts\/sql\//;

function git(args) {
  return execFileSync("git", args, { encoding: "utf8" });
}

let REF_COMPARADA = null;

function arquivos() {
  const ref = process.env.GITHUB_BASE_REF ? `origin/${process.env.GITHUB_BASE_REF}` : BASE;
  try {
    const base = git(["merge-base", "HEAD", ref]).trim();
    REF_COMPARADA = base;
    return git(["diff", "--name-only", base, "HEAD"])
      .split("\n")
      .filter(Boolean);
  } catch (erro) {
    // Checkout raso (actions/checkout com depth=1) nao tem merge base. Compara
    // o topo das duas refs em vez de desistir: sair com verde em silencio
    // deixaria a regra do CHANGELOG sem efeito justamente no CI.
    try {
      REF_COMPARADA = ref;
      return git(["diff", "--name-only", ref, "HEAD"])
        .split("\n")
        .filter(Boolean);
    } catch (erroDeDiff) {
      console.error(
        "FALHOU: nao foi possivel comparar com 'origin/" +
          (process.env.GITHUB_BASE_REF || "main") +
          "' (" +
          String(erroDeDiff.message || erroDeDiff).split("\n")[0] +
          "). Faca checkout com 'fetch-depth: 0' ou exporte CHANGELOG_BASE.",
      );
      process.exit(1);
    }
  }
}

const diff = arquivos();
const mexeuCodigo = diff.some((f) => ALVO.test(f) && !IGNORA.test(f));
if (!mexeuCodigo) {
  console.log("ok: nenhuma alteracao de codigo/configuracao neste PR.");
  process.exit(0);
}

if (!diff.includes("CHANGELOG.md")) {
  console.error(
    "FALHOU: este PR altera codigo mas nao toca o CHANGELOG.md.\n" +
      "Acrescente uma linha em '## [Unreleased]' (secao Adicionado/Alterado/Corrigido/Removido), formato:\n" +
      "  - **<O que mudou>**: <efeito para quem usa>. PR #<numero>.\n" +
      "Ver CONTRIBUTING.md > Registro de mudanca (CHANGELOG).",
  );
  process.exit(1);
}

if (!existsSync("CHANGELOG.md")) {
  console.error("FALHOU: CHANGELOG.md nao existe.");
  process.exit(1);
}

const texto = readFileSync("CHANGELOG.md", "utf8");
// Tem que ser cabecalho no inicio da linha: "## [Unreleased]" aparece antes
// em texto corrido e indexOf simples pegava essa mencao.
const achado = /^## \[Unreleased\]/m.exec(texto);
const i = achado ? achado.index : -1;
if (i < 0) {
  console.error("FALHOU: CHANGELOG.md nao tem secao '## [Unreleased]'.");
  process.exit(1);
}
// A secao Unreleased termina no proximo "## [" no inicio da linha.
const fim = /^## \[/m.exec(texto.slice(i + 4));
const secao = texto.slice(i, fim ? i + 4 + fim.index : texto.length);
// Ter item nao basta: a secao ja nasce cheia. O PR precisa acrescentar algo.
// Sem base acessivel (clone raso) fica so a presenca de item proprio.
const base = REF_COMPARADA || BASE;
let anterior = "";
try {
  // A base pode estar gravada com CRLF: normaliza antes de fatiar, senao
  // /^## \[/m nao acha o cabecalho e a comparacao vira contra vazio.
  const noBase = git(["show", `${base}:CHANGELOG.md`]).replace(/\r\n/g, "\n");
  const j = /^## \[Unreleased\]/m.exec(noBase);
  if (j) {
    const f = /^## \[/m.exec(noBase.slice(j.index + 4));
    anterior = noBase.slice(j.index, f ? j.index + 4 + f.index : noBase.length);
  }
} catch {
  anterior = "";
}
const itens = (t) => new Set((t.match(/^- .+$/gm) || []).map((l) => l.trim()));
// Os Sets sao calculados uma vez: recriar dentro do filter nao quebra nada,
// mas deixava a comparacao dependente de efeito colateral.
const doBase = itens(anterior);
const novos = [...itens(secao)].filter((l) => !doBase.has(l));
// Sem base legivel (checkout raso) a comparacao acima fica com base vazia:
// nesse caso exigir item na secao e o maximo que da para provar, e e melhor
// que passar sem checar nada.
// Se a base puder ser lida, o PR tem de acrescentar item que ela nao tinha.
// Sem base (checkout raso) exige item na secao: passar calado deixaria a regra
// sem efeito justamente no CI.
const registrou = doBase.size > 0 ? novos.length > 0 : itens(secao).size > 0;
if (!registrou) {
  console.error("FALHOU: a secao '## [Unreleased]' nao ganhou nenhum item neste PR.");
  process.exit(1);
}
console.log("ok: CHANGELOG.md atualizado em [Unreleased].");