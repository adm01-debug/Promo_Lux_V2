#!/usr/bin/env node
// Compara as funcoes PUBLICADAS no Supabase com as da main (E108).
//
// "Igual a main" = publicada depois do ultimo commit que tocou a funcao ou
// qualquer arquivo que ela importa dentro de supabase/functions/. Mesma regra
// do funcoes_no_ar.py do ecossistema, para os dois darem o mesmo numero.
//
// O deploy-watchdog so ve execucao presa; este ve codigo publicado velho.
// So le: nao aplica migration, nao publica funcao, nao escreve em producao.
//
//   SUPABASE_ACCESS_TOKEN=... SUPABASE_PROJECT_REF=... node scripts/compare-funcoes-no-ar.mjs
//   ... --json  (saida para maquina)
// Sai com codigo 1 quando alguma funcao esta fora do ar ou atrasada.

import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import posix from 'node:path/posix';

const BASE = 'supabase/functions/';
const REF = process.env.SUPABASE_PROJECT_REF;
const TOKEN = process.env.SUPABASE_ACCESS_TOKEN;
const JSON_OUT = process.argv.includes('--json');
const MAXX_MS = 40_000;

function git(args) {
  return execFileSync('git', args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
}

// Nome publicado -> funcao declarada no codigo da main.
function funcoesDaMain(ref) {
  const arquivos = git(['ls-tree', '-r', '--name-only', ref, BASE])
    .split('\n')
    .filter((p) => p.endsWith('.ts') || p.endsWith('.js') || p.endsWith('.json') || p.endsWith('.mjs') || p.endsWith('.tsx'));
  const conjunto = new Set(arquivos);

  // Ultimo commit (primeiro pai) que tocou cada arquivo.
  const quando = new Map();
  let t = 0;
  for (const linha of git(['log', '--first-parent', '--format=@%ct', '--name-only', ref, '--', BASE]).split('\n')) {
    if (linha.startsWith('@')) t = Number(linha.slice(1));
    else if (linha) if (!quando.has(linha)) quando.set(linha, t);
  }

  const cache = new Map();
  const fonte = (p) => {
    if (!cache.has(p)) cache.set(p, git(['show', `${ref}:${p}`]));
    return cache.get(p);
  };
  // Arquivos que a funcao importa de verdade (relativos, seguindo os imports).
  const fecho = (entrada) => {
    const vistos = new Set();
    const fila = [entrada];
    while (fila.length) {
      const p = fila.pop();
      if (vistos.has(p) || !conjunto.has(p)) continue;
      vistos.add(p);
      const texto = fonte(p);
      for (const m of texto.matchAll(/(?:from|import)\s*\(?\s*['"](\.{1,2}\/[^'"]+)['"]/g)) {
        fila.push(posix.normalize(posix.join(posix.dirname(p), m[1])));
      }
    }
    return vistos;
  };

  const funcoes = [...conjunto]
    .filter((p) => p.split('/').length >= 4 && !p.split('/')[2].startsWith('_') && p.split('/')[3].startsWith('index.'))
    .map((p) => p.split('/')[2])
    .sort();

  const ultimoCommit = new Map();
  for (const f of funcoes) {
    const entrada = [...conjunto].find((p) => p.startsWith(`${BASE}${f}/index.`));
    let maior = 0;
    for (const p of fecho(entrada)) maior = Math.max(maior, quando.get(p) ?? 0);
    ultimoCommit.set(f, maior);
  }
  return ultimoCommit;
}

async function publicadas() {
  const r = await fetch(`https://api.supabase.com/v1/projects/${REF}/functions`, {
    headers: { Authorization: `Bearer ${TOKEN}`, 'User-Agent': 'promo-lux-ci' },
    signal: AbortSignal.timeout(MAXX_MS),
  });
  if (!r.ok) throw new Error(`API do Supabase respondeu ${r.status}`);
  return new Map((await r.json()).map((f) => [f.slug, Math.floor(f.updated_at / 1000)]));
}

const principal = async () => {
  if (!REF || !TOKEN) {
    console.error('faltam SUPABASE_PROJECT_REF e SUPABASE_ACCESS_TOKEN');
    process.exit(2);
  }
  const main = funcoesDaMain('origin/main');
  const ar = await publicadas();

  const faltam = [...main.keys()].filter((f) => !ar.has(f));
  const sobram = [...ar.keys()].filter((f) => !main.has(f));
  const atrasadas = [...main.entries()]
    .filter(([f, c]) => ar.has(f) && ar.get(f) < c)
    .map(([f, c]) => ({ funcao: f, horas: Math.round((c - ar.get(f)) / 3600) }))
    .sort((a, b) => b.horas - a.horas);

  const resultado = { main: main.size, noAr: ar.size, faltam, sobram, atrasadas };
  if (JSON_OUT) {
    console.log(JSON.stringify(resultado, null, 2));
  } else {
    console.log(`main ${main.size} | no ar ${ar.size} | faltam ${faltam.length} | sobram ${sobram.length} | atrasadas ${atrasadas.length}`);
    for (const f of faltam) console.log(`  fora do ar: ${f}`);
    for (const f of sobram) console.log(`  sem codigo na main: ${f}`);
    for (const a of atrasadas) console.log(`  atrasada ${a.horas} h: ${a.funcao}`);
  }
  if (faltam.length || atrasadas.length) {
    console.error(`\nFALHOU: ${faltam.length} funcao(oes) fora do ar e ${atrasadas.length} atrasada(s) em relacao a main.`);
    process.exit(1);
  }
};

principal().catch((e) => {
  console.error(`NAO MEDIDO: ${e.message}`);
  process.exit(2);
});
