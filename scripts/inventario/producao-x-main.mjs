#!/usr/bin/env node
/**
 * Compara a produção com a main, toda semana. Só leitura: não aplica, não publica e não apaga nada.
 *
 *   1. Migrations: número E nome de cada arquivo x `supabase_migrations.schema_migrations`.
 *   2. Edge functions: toda função da main responde no projeto, e nenhuma aposentada
 *      (`supabase/functions/retired.txt`) continua no ar.
 *   3. Publicação: o último "Deploy em Production" concluído contém o último commit que mexeu
 *      nas funções. Existir não prova que a versão no ar é a da main.
 *
 * Sem o token de gestão da Supabase (ele fica atrás do revisor do Environment `Production`), uma
 * função publicada por fora e sem linha em `retired.txt` não aparece aqui: quem a acha é
 * `scripts/check-functions-orphans.sh`, no functions-retirement.yml.
 *
 * O que não deu para ler conta como falha: "não verificado" não é "igual".
 *
 * Uso: node scripts/inventario/producao-x-main.mjs <registro.json>
 *   registro.json = [{"version": "...", "name": "..."}], lido do banco pelo workflow.
 *   Ambiente: GH_TOKEN e GITHUB_REPOSITORY (execuções do deploy).
 */
import { execFileSync } from 'node:child_process';
import { appendFileSync, readFileSync, readdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const FUNCOES = 'supabase/functions';
const DEPLOY = 'edge-functions-deploy.yml';
const JOB_DO_DEPLOY = 'Deploy em Production';
/** Deploy recém-disparado pode estar na fila ou esperando o revisor: até aqui não é divergência. */
export const TOLERANCIA_HORAS = 24;

/** @returns {string[]} problemas; vazio = igual. */
export function compararMigrations(arquivos, registro) {
  const problemas = [];
  const main = new Map();
  for (const arquivo of arquivos.filter((a) => a.endsWith('.sql'))) {
    const partes = /^(\d{14})_(.+)\.sql$/.exec(arquivo);
    if (!partes) problemas.push(`migration com nome fora do padrão: ${arquivo}`);
    else if (main.has(partes[1])) problemas.push(`dois arquivos com a versão ${partes[1]}`);
    else main.set(partes[1], partes[2]);
  }
  const banco = new Map(registro.map((r) => [String(r.version), r.name ?? '']));
  if (main.size === 0 || banco.size === 0) {
    problemas.push(`leitura vazia (main ${main.size}, produção ${banco.size}): nada foi comparado`);
    return problemas;
  }
  for (const [versao, nome] of main) {
    if (!banco.has(versao)) problemas.push(`na main e fora da produção: ${versao}_${nome}`);
    else if (banco.get(versao) !== nome) {
      problemas.push(`mesmo número, outro nome: ${versao} é "${nome}" na main e "${banco.get(versao)}" na produção`);
    }
  }
  for (const [versao, nome] of banco) {
    if (!main.has(versao)) problemas.push(`na produção e sem arquivo na main: ${versao}_${nome}`);
  }
  return problemas;
}

/**
 * @param {string[]} locais funções da main
 * @param {string[]} aposentadas nomes de retired.txt
 * @param {Map<string, 'no-ar'|'ausente'|'desconhecido'>} situacao
 */
export function compararFuncoes(locais, aposentadas, situacao) {
  const problemas = [];
  if (locais.length === 0) problemas.push('nenhuma função encontrada na main: nada foi comparado');
  for (const nome of locais) {
    const s = situacao.get(nome);
    if (s === 'ausente') problemas.push(`função na main e fora do ar: ${nome}`);
    else if (s !== 'no-ar') problemas.push(`função não verificada: ${nome}`);
  }
  for (const nome of aposentadas) {
    if (locais.includes(nome)) continue;
    const s = situacao.get(nome);
    if (s === 'no-ar') problemas.push(`função aposentada ainda no ar: ${nome}`);
    else if (s !== 'ausente') problemas.push(`função não verificada: ${nome}`);
  }
  return problemas;
}

/**
 * @param {{ultimoCommit: string, horasDoCommit: number, publicado: string|null, contem: boolean}} d
 * @returns {{problema?: string, aviso?: string}}
 */
export function julgarPublicacao({ ultimoCommit, horasDoCommit, publicado, contem }) {
  if (publicado && contem) return {};
  const texto = publicado
    ? `a publicação mais recente (${publicado.slice(0, 8)}) não contém ${ultimoCommit.slice(0, 8)}, último commit das funções`
    : `nenhuma publicação concluída encontrada para ${ultimoCommit.slice(0, 8)}`;
  return horasDoCommit < TOLERANCIA_HORAS
    ? { aviso: `${texto}; commit com menos de ${TOLERANCIA_HORAS} h` }
    : { problema: texto };
}

/**
 * Só o 404 do próprio gateway prova ausência: uma função no ar também pode responder 404.
 * 429, 502, 503 e 504 não dizem se ela existe ou se está saudável.
 */
export function situacaoDaResposta(status, corpo) {
  if ([429, 502, 503, 504].includes(status)) return 'desconhecido';
  if (status !== 404) return 'no-ar';
  try {
    return JSON.parse(corpo)?.code === 'NOT_FOUND' ? 'ausente' : 'no-ar';
  } catch {
    return 'no-ar';
  }
}

export function lerAposentadas(texto) {
  return texto
    .split(/\r?\n/)
    .map((l) => l.replace(/#.*/, '').trim())
    .filter(Boolean);
}

async function consultarFuncao(base, nome) {
  for (let tentativa = 1; tentativa <= 3; tentativa++) {
    try {
      const r = await fetch(`${base}/${nome}`, { method: 'OPTIONS', signal: AbortSignal.timeout(20_000) });
      const s = situacaoDaResposta(r.status, await r.text());
      if (s !== 'desconhecido') return s;
    } catch {
      // rede ou prazo: tenta de novo
    }
    await new Promise((ok) => setTimeout(ok, 1500 * tentativa));
  }
  return 'desconhecido';
}

async function github(caminho) {
  const r = await fetch(`https://api.github.com/repos/${process.env.GITHUB_REPOSITORY}/${caminho}`, {
    headers: { Authorization: `Bearer ${process.env.GH_TOKEN}`, Accept: 'application/vnd.github+json' },
    signal: AbortSignal.timeout(30_000),
  });
  if (!r.ok) throw new Error(`GitHub respondeu ${r.status} em ${caminho}`);
  return r.json();
}

/** Commit que está no ar: o do job de produção que terminou por último (reexecução antiga conta). */
async function commitPublicado() {
  const { workflow_runs: execucoes } = await github(
    `actions/workflows/${DEPLOY}/runs?branch=main&status=success&per_page=5`,
  );
  let ultimo = null;
  for (const e of execucoes) {
    const { jobs } = await github(`actions/runs/${e.id}/jobs`);
    const job = jobs.find((j) => j.name === JOB_DO_DEPLOY && j.conclusion === 'success');
    if (job && (!ultimo || job.completed_at > ultimo.quando)) ultimo = { sha: e.head_sha, quando: job.completed_at };
  }
  return ultimo?.sha ?? null;
}

const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();

function contemCommit(commit, publicado) {
  try {
    execFileSync('git', ['merge-base', '--is-ancestor', commit, publicado], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

async function main(arquivoDoRegistro) {
  if (!arquivoDoRegistro) throw new Error('uso: producao-x-main.mjs <registro.json>');
  const problemas = compararMigrations(
    readdirSync('supabase/migrations'),
    JSON.parse(readFileSync(arquivoDoRegistro, 'utf8')),
  );

  const projeto = /^project_id\s*=\s*"([a-z0-9]{20})"/m.exec(readFileSync('supabase/config.toml', 'utf8'))?.[1];
  if (!projeto) throw new Error('project_id não encontrado em supabase/config.toml');
  const locais = readdirSync(FUNCOES, { withFileTypes: true })
    .filter((d) => d.isDirectory() && !d.name.startsWith('_'))
    .map((d) => d.name);
  const aposentadas = lerAposentadas(readFileSync(`${FUNCOES}/retired.txt`, 'utf8'));
  const situacao = new Map();
  const fila = [...new Set([...locais, ...aposentadas])];
  await Promise.all(
    Array.from({ length: 5 }, async () => {
      for (let nome = fila.pop(); nome; nome = fila.pop()) {
        situacao.set(nome, await consultarFuncao(`https://${projeto}.supabase.co/functions/v1`, nome));
      }
    }),
  );
  problemas.push(...compararFuncoes(locais, aposentadas, situacao));

  const [ultimoCommit, data] = git('log', '-1', '--format=%H %cI', '--', FUNCOES, 'supabase/config.toml').split(' ');
  const publicado = await commitPublicado();
  const { problema, aviso } = julgarPublicacao({
    ultimoCommit,
    horasDoCommit: (Date.now() - Date.parse(data)) / 3_600_000,
    publicado,
    contem: publicado !== null && contemCommit(ultimoCommit, publicado),
  });
  if (problema) problemas.push(problema);
  if (aviso) console.log(`::warning::${aviso}`);

  const linhas = problemas.length
    ? [`### Produção diferente da main: ${problemas.length} ponto(s)`, ...problemas.map((p) => `- ${p}`)]
    : [`### Produção igual à main`, `- migrations e ${locais.length} funções conferidas${aviso ? '' : ', com a última publicação'}`];
  if (aviso) linhas.push(`- aviso: ${aviso}`);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${linhas.join('\n')}\n`);
  console.log(linhas.join('\n'));
  for (const p of problemas) console.log(`::error::${p}`);
  return problemas.length ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv[2]).then(
    (codigo) => process.exit(codigo),
    (erro) => {
      console.error(`::error::comparação não concluída: ${erro.message}`);
      process.exit(1);
    },
  );
}
