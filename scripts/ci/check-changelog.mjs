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

function arquivos() {
  const ref = process.env.GITHUB_BASE_REF ? `origin/${process.env.GITHUB_BASE_REF}` : BASE;
  try {
    const base = git(["merge-base", "HEAD", ref]).trim();
    return git(["diff", "--name-only", base, "HEAD"])
      .split("\n")
      .filter(Boolean);
  } catch (erro) {
    // Checkout raso (actions/checkout com depth=1) nao tem merge base. Compara
    // o topo das duas refs em vez de desistir: sair com verde em silencio
    // deixaria a regra do CHANGELOG sem efeito justamente no CI.
    try {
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
const i = texto.indexOf("## [Unreleased]");
if (i < 0) {
  console.error("FALHOU: CHANGELOG.md nao tem secao '## [Unreleased]'.");
  process.exit(1);
}
// A secao Unreleased termina no proximo "## ["
const proximo = texto.indexOf("\n## [", i + 1);
const secao = texto.slice(i, proximo < 0 ? texto.length : proximo);
if (!/^\s*-\s+\S/m.test(secao)) {
  console.error("FALHOU: a secao '## [Unreleased]' nao ganhou nenhum item neste PR.");
  process.exit(1);
}
console.log("ok: CHANGELOG.md atualizado em [Unreleased].");