#!/usr/bin/env node
// Gera `inventario/estado/crons.json`: os agendamentos pg_cron que as migrations
// declaram, com o estado liquido depois de aplicar schedule/unschedule na ordem
// em que o Supabase aplica os arquivos.
//
// Uso: node scripts/inventario/gerar-crons.mjs
//      node scripts/inventario/gerar-crons.mjs --check   (nao escreve; falha se o arquivo estiver velho)
//
// NAO le o banco: ver inventario/estado/README.md para a consulta que confronta
// esta lista com `cron.job` de producao.
import { readdirSync, readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { estadoLiquido } from "./crons.mjs";

const RAIZ = fileURLToPath(new URL("../../", import.meta.url));
const DIR = join(RAIZ, "supabase/migrations");
const OUT = join(RAIZ, "inventario/estado");
const ARQUIVO = join(OUT, "crons.json");

const migrations = readdirSync(DIR)
  .filter((f) => f.endsWith(".sql"))
  .sort()
  .map((f) => ({ arquivo: f, sql: readFileSync(join(DIR, f), "utf8") }));

const estado = estadoLiquido(migrations);

const edges = new Set(estado.ativos.filter((j) => j.alvo.tipo === "edge_function").map((j) => j.alvo.nome));
const existe = (nome) => existsSync(join(RAIZ, "supabase/functions", nome, "index.ts"));

const payload = {
  gerado_por: "scripts/inventario/gerar-crons.mjs",
  migrations_lidas: migrations.length,
  total_ativos: estado.ativos.length,
  // Agendamento que chama edge function que saiu do repositorio: o job continua
  // no banco batendo numa function que ainda esta publicada (deploy roda sem
  // --prune). Cruzar com supabase/functions/retired.txt antes de concluir algo.
  edges_alvo_sem_pasta_no_repo: [...edges].filter((n) => !existe(n)).sort(),
  ativos: estado.ativos,
  desagendados: estado.desagendados,
  unschedule_sem_nome: estado.unschedule_sem_nome,
};

const texto = `${JSON.stringify(payload, null, 2)}\n`;

if (process.argv.includes("--check")) {
  const atual = existsSync(ARQUIVO) ? readFileSync(ARQUIVO, "utf8") : "";
  if (atual !== texto) {
    console.error("inventario/estado/crons.json desatualizado: rode `npm run inventario:crons`.");
    process.exit(1);
  }
  console.log(`crons.json em dia (${payload.total_ativos} agendamentos).`);
  process.exit(0);
}

mkdirSync(OUT, { recursive: true });
writeFileSync(ARQUIVO, texto);
console.log(`inventario/estado/crons.json: ${payload.total_ativos} agendamentos ativos no versionado.`);
