// Etapa 279 do docs/qa/04-PLANO.md (achado G8-1).
// supabase/functions/mcp/index.ts e gerado pelo plugin do Vite a partir de
// src/lib/mcp/, mas e versionado -- logo pode ficar para tras das dependencias
// sem ninguem notar. Este script roda DEPOIS do build: se o arquivo gerado
// diferir do versionado, o CI falha e o autor sobe a regeracao no mesmo PR.
import { execSync } from "node:child_process";
import fs from "node:fs";

const ARQ = "supabase/functions/mcp/index.ts";

if (!fs.existsSync(ARQ)) {
  console.error(`ERRO: ${ARQ} nao existe: a geracao do plugin mudou de caminho.`);
  process.exit(1);
}

let diff = "";
try {
  diff = execSync(`git diff -- ${ARQ}`, { encoding: "utf8" });
} catch {
  console.error("ERRO: nao foi possivel rodar git diff (o checkout precisa do historico).");
  process.exit(1);
}

if (diff.trim()) {
  const versoes = diff
    .split("\n")
    .filter((l) => l.startsWith("-") || l.startsWith("+"))
    .filter((l) => !l.startsWith("---") && !l.startsWith("+++"));
  console.error(`ERRO: ${ARQ} divergiu do gerador (${versoes.length} linha(s)):`);
  console.error(versoes.slice(0, 20).join("\n"));
  console.error("\nO arquivo e gerado pelo build. Rode `npm run build` e comite o resultado.");
  process.exit(1);
}

console.log(`OK: ${ARQ} esta igual ao que o gerador produz.`);
