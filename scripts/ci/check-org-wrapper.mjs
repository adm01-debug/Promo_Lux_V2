#!/usr/bin/env node
/**
 * Etapa 300 do docs/qa/04-PLANO.md (achado G30-3).
 *
 * O wrapper `db` de src/integrations/supabase/withOrg.ts e convencao, nao
 * barreira: nada impede que a proxima consulta crua em tabela de organizacao
 * apareca. Este guard mede e, a partir de um limite, recusa.
 *
 * Regra: em `src/`, chamar `supabase.from("<tabela de ORG_SCOPED_TABLES>")` e
 * acusado. O proprio wrapper usa `supabase.from` por dentro, entao
 * `src/integrations/supabase/` fica fora do escopo. Tabela global
 * (feature_flags, health_checks, ...) nao e acusada: a lista vem de
 * ORG_SCOPED_TABLES, nao de um palpite.
 *
 * Modo: por padrao AVISA e compara com o teto em scripts/ci/org-wrapper-baseline.json
 * (o "ratchet" do lint, mesma ideia). Falha se o numero SUBIR. `--update-baseline`
 * regrava o teto; `--strict` falha com qualquer ocorrencia.
 */
import { readFileSync, writeFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const RAIZ = new URL("../..", import.meta.url).pathname;
const BASELINE = join(RAIZ, "scripts/ci/org-wrapper-baseline.json");

/** Le ORG_SCOPED_TABLES do proprio withOrg.ts: uma fonte de verdade so. */
function tabelasEscopadas() {
  const src = readFileSync(
    join(RAIZ, "src/integrations/supabase/withOrg.ts"),
    "utf8",
  );
  const bloco = src.match(
    /export const ORG_SCOPED_TABLES = new Set<string>\(\[([\s\S]*?)\]\)/,
  );
  if (!bloco) {
    console.error(
      "::error::nao encontrei ORG_SCOPED_TABLES em src/integrations/supabase/withOrg.ts",
    );
    process.exit(1);
  }
  return new Set([...bloco[1].matchAll(/"([a-z0-9_]+)"/g)].map((m) => m[1]));
}

function arquivos(dir, acc = []) {
  for (const nome of readdirSync(dir)) {
    const p = join(dir, nome);
    if (statSync(p).isDirectory()) {
      arquivos(p, acc);
    } else if (/\.(ts|tsx)$/.test(nome)) {
      acc.push(p);
    }
  }
  return acc;
}

const ESCOPADAS = tabelasEscopadas();
const FORA_DE_ESCOPO = [
  "src/integrations/supabase/", // o wrapper e seus testes usam supabase.from por dentro
];

const achados = [];
for (const arquivo of arquivos(join(RAIZ, "src"))) {
  const rel = relative(RAIZ, arquivo);
  if (FORA_DE_ESCOPO.some((p) => rel.startsWith(p))) continue;
  const linhas = readFileSync(arquivo, "utf8").split("\n");
  linhas.forEach((linha, i) => {
    if (linha.includes("org-wrapper-allow")) return;
    // supabase.from("tabela") — o `db.from(...)` do wrapper nao casa.
    for (const m of linha.matchAll(
      /\bsupabase\s*\.\s*from\s*\(\s*["']([a-z0-9_]+)["']/g,
    )) {
      if (ESCOPADAS.has(m[1]))
        achados.push({ arquivo: rel, linha: i + 1, tabela: m[1] });
    }
  });
}

const estrito = process.argv.includes("--strict");
const atualizar = process.argv.includes("--update-baseline");

if (atualizar) {
  writeFileSync(
    BASELINE,
    `${JSON.stringify({ teto: achados.length, achados }, null, 2)}\n`,
  );
  console.log(`baseline regravado: teto=${achados.length}`);
  process.exit(0);
}

let teto = Infinity;
try {
  teto = JSON.parse(readFileSync(BASELINE, "utf8")).teto ?? Infinity;
} catch {
  console.log(
    "::warning::sem baseline; rode node scripts/ci/check-org-wrapper.mjs --update-baseline",
  );
}

for (const a of achados) {
  const nivel = estrito || achados.length > teto ? "error" : "warning";
  console.log(
    `::${nivel} file=${a.arquivo},line=${a.linha}::consulta crua em tabela de organizacao ` +
      `("${a.tabela}") — use o wrapper db de @/integrations/supabase/withOrg`,
  );
}

console.log(
  `Wrapper de organizacao: ${achados.length} consulta(s) crua(s), teto=${teto}`,
);

if (estrito && achados.length > 0) {
  console.error(
    `::error::--strict: ${achados.length} consulta(s) crua(s) em tabela de organizacao.`,
  );
  process.exit(1);
}
if (achados.length > teto) {
  console.error(
    `::error::o numero de consultas cruas SUBIU (${achados.length} > ${teto}). ` +
      `Use o wrapper db, ou justifique com o marcador org-wrapper-allow na linha.`,
  );
  process.exit(1);
}
console.log("OK: nenhuma consulta crua nova em tabela de organizacao.");
