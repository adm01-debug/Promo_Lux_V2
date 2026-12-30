#!/usr/bin/env node
// Guarda do lint: import de VALOR repetido do mesmo modulo local quebra o boot
// da function (TS2300 Duplicate identifier) e ela responde 503 BOOT_ERROR.
// `import type` do mesmo modulo e legal — type-only do mesmo arquivo ja e
// permitido pelo tsc, entao nao conta como duplicata.
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const raiz = process.argv[2] || "supabase/functions";
const achados = [];

function arquivos(dir) {
  const saida = [];
  for (const nome of readdirSync(dir)) {
    const caminho = join(dir, nome);
    if (statSync(caminho).isDirectory()) saida.push(...arquivos(caminho));
    else if (nome.endsWith(".ts")) saida.push(caminho);
  }
  return saida;
}

// Linha de import que conta: `import ... from "..."` ou continuação
// `} from "..."` de um import de varias linhas. Guarda se tem `type`.
function linhasDeImport(texto) {
  const linhas = texto.split("\n");
  const saida = [];
  let dentro = false;
  let comecaEm = 0;
  let temType = false;
  for (let i = 0; i < linhas.length; i++) {
    const l = linhas[i];
    if (!dentro) {
      const m = l.match(/^\s*import\s+(.*)$/);
      if (!m) {
        const c = l.match(/^\s*\}\s*from\s+"([^"]+)"/);
        if (c) saida.push({ modulo: c[1], type: false, linha: i + 1 });
        continue;
      }
      dentro = true;
      comecaEm = i + 1;
      temType = /^\s*type\b/.test(m[1]);
    }
    const f = l.match(/\bfrom\s+"([^"]+)"/);
    if (f) {
      saida.push({ modulo: f[1], type: temType, linha: comecaEm });
      dentro = false;
      temType = false;
    }
  }
  return saida;
}

for (const caminho of arquivos(raiz)) {
  const vistos = new Set();
  for (const imp of linhasDeImport(readFileSync(caminho, "utf8"))) {
    if (!imp.modulo.startsWith(".") || imp.type) continue;
    if (vistos.has(imp.modulo)) {
      achados.push(`${caminho}:${imp.linha}:import repetido de ${imp.modulo}`);
    }
    vistos.add(imp.modulo);
  }
}

if (achados.length) {
  console.log(achados.join("\n"));
  process.exit(0); // a decisao de reprovar fica no shell, que usa o mesmo contador
}