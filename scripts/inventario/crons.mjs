// Leitura dos agendamentos `pg_cron` declarados nas migrations (etapas 147/148).
//
// Por que existe: os agendamentos vivem DENTRO do banco, e `cron.schedule` e
// idempotente pelo nome -- a ultima migration que cita um nome e a que vale.
// Contar `cron.schedule` com grep de uma linha subconta: a auditoria de 22/11
// chegou a "18 agendamentos versionados" com
// `grep -rhoE "cron\.schedule\('[^']+'"`, que nao casa as chamadas quebradas
// em varias linhas -- e foi assim que `send-scheduled-reports-hourly`
// (20261121230000:355) passou por "nao versionado" estando versionado.
//
// Este modulo refaz a conta do jeito certo: le as migrations em ordem de nome
// (a mesma ordem em que o Supabase as aplica), aplica cada `cron.schedule` e
// cada `cron.unschedule('nome')` sobre um mapa, e devolve o estado liquido.
//
// `cron.unschedule(variavel)` nao traz o nome no argumento, mas as migrations
// deste repositorio sempre resolvem o jobid por um predicado literal
// (`where jobname = 'x'` ou `jobname in (...)`): esses nomes sao lidos do
// predicado, nao adivinhados. Resta um caso sem nome literal nenhum
// (`command ilike '%...%'`), contado em `unschedule_sem_nome`.
//
// `cron.alter_job(..., active := false)` pausa sem remover (E196): o nome vem do
// predicado no proprio argumento ou, em laco, do `array[...]` do `foreach`.
//
// Limite honesto: so ve o que esta versionado. Agendamento criado pelo painel
// nao aparece aqui.

/** Acha o fechamento do parentese aberto em `abre`, ignorando o que esta em $tag$...$tag$ e em '...'. */
function fimDaChamada(sql, abre) {
  let nivel = 0;
  for (let i = abre; i < sql.length; i++) {
    const c = sql[i];
    if (c === "$") {
      const tag = /^\$[a-zA-Z_]*\$/.exec(sql.slice(i));
      if (tag) {
        const fim = sql.indexOf(tag[0], i + tag[0].length);
        i = fim < 0 ? sql.length : fim + tag[0].length - 1;
        continue;
      }
    }
    if (c === "'") {
      const fim = sql.indexOf("'", i + 1);
      i = fim < 0 ? sql.length : fim;
      continue;
    }
    if (c === "(") nivel++;
    else if (c === ")") {
      nivel--;
      if (nivel === 0) return i;
    }
  }
  return -1;
}

/** Remove comentarios `-- ...` de linha para nao casar `cron.schedule` citado em prosa. */
export function semComentarios(sql) {
  return sql
    .split("\n")
    .map((linha) => {
      let dentro = false;
      for (let i = 0; i < linha.length - 1; i++) {
        if (linha[i] === "'") dentro = !dentro;
        else if (!dentro && linha[i] === "-" && linha[i + 1] === "-") return linha.slice(0, i);
      }
      return linha;
    })
    .join("\n");
}

/** Nomes de job citados em predicados `jobname = 'x'` / `jobname in ('a','b')`. */
export function nomesEmPredicado(sql) {
  const nomes = [];
  for (const m of sql.matchAll(/jobname\s*(?:=|in)\s*(\(?)([^;)]*?)(\)|;|$)/gi)) {
    for (const lit of m[2].matchAll(/'([^']+)'/g)) nomes.push(lit[1]);
  }
  return [...new Set(nomes)];
}

/**
 * Alvo do job: edge function invocada por `net.http_post`, ou as funcoes SQL
 * chamadas (um comando pode chamar varias, como `daily-log-retention`).
 */
export function alvoDoComando(corpo) {
  const edge = /functions\/v1\/([a-z0-9-]+)/i.exec(corpo);
  if (edge) return { tipo: "edge_function", nome: edge[1] };
  const rpc = [
    ...new Set(
      [...corpo.matchAll(/\b(?:select|perform)\s+(?:\*\s+from\s+)?(?:public\.)?([a-z0-9_]+)\s*\(/gi)].map(
        (m) => m[1],
      ),
    ),
  ];
  if (rpc.length) return { tipo: "funcao_sql", nome: rpc[0], funcoes: rpc };
  return { tipo: "indeterminado", nome: null };
}

/** Nomes percorridos por `foreach x in array array['a','b']`. */
function nomesEmLaco(sql) {
  return [...sql.matchAll(/foreach\s+\w+\s+in\s+array\s+array\s*\[([^\]]*)\]/gi)].flatMap((m) =>
    [...m[1].matchAll(/'([^']+)'/g)].map((x) => x[1]),
  );
}

/**
 * Extrai de UM arquivo de migration os agendamentos criados, removidos e pausados/religados.
 * @returns {{agendados: Array<{nome:string, expressao:string, alvo:object}>, removidos: string[],
 *   alterados: Array<{nome:string, ativo:boolean}>, unschedule_sem_nome: number, alter_job_sem_nome: number}}
 */
export function lerMigration(sql) {
  const limpo = semComentarios(sql);
  const agendados = [];
  const removidos = [];
  const alterados = [];
  let semNome = 0;
  let alterSemNome = 0;

  const re = /cron\.(schedule|unschedule|alter_job)\s*\(/gi;
  let m;
  while ((m = re.exec(limpo)) !== null) {
    const abre = limpo.indexOf("(", m.index);
    const fecha = fimDaChamada(limpo, abre);
    if (fecha < 0) continue;
    const args = limpo.slice(abre + 1, fecha);

    if (m[1].toLowerCase() === "alter_job") {
      // Sem `active` no argumento nao muda o estado (ex.: troca de comando).
      const ativo = /\bactive\s*(?::=|=>)\s*(true|false)\b/i.exec(args);
      if (!ativo) continue;
      let nomes = nomesEmPredicado(args);
      if (!nomes.length) nomes = [...new Set([...nomesEmLaco(limpo), ...nomesEmPredicado(limpo)])];
      if (!nomes.length) alterSemNome++;
      for (const nome of nomes) alterados.push({ nome, ativo: ativo[1].toLowerCase() === "true" });
      continue;
    }

    if (m[1].toLowerCase() === "unschedule") {
      const nome = /^\s*'([^']+)'/.exec(args);
      if (nome) {
        removidos.push(nome[1]);
      } else {
        // Argumento e variavel/jobid: o nome vem do predicado que resolveu o id.
        const porPredicado = nomesEmPredicado(limpo);
        if (porPredicado.length) removidos.push(...porPredicado);
        else semNome++;
      }
      continue;
    }

    // cron.schedule(nome, expressao, comando): os dois primeiros argumentos sao
    // literais nas 100% das chamadas versionadas; sem eles nao ha o que afirmar.
    const literais = [...args.matchAll(/'((?:[^']|'')*)'/g)].map((x) => x[1]);
    if (literais.length < 2) continue;
    agendados.push({
      nome: literais[0],
      expressao: literais[1],
      alvo: alvoDoComando(args.slice(args.indexOf(literais[1]) + literais[1].length)),
    });
  }

  return {
    agendados,
    removidos: [...new Set(removidos)],
    alterados,
    unschedule_sem_nome: semNome,
    alter_job_sem_nome: alterSemNome,
  };
}

/**
 * Estado liquido depois de aplicar as migrations na ordem recebida.
 * @param {Array<{arquivo:string, sql:string}>} migrations ja ordenadas por nome
 */
export function estadoLiquido(migrations) {
  const ativos = new Map();
  const removidos = new Map();
  let semNome = 0;
  let alterSemNome = 0;

  // Em cada arquivo as remocoes sao aplicadas antes dos agendamentos: e a ordem
  // real das migrations deste repositorio, que sempre desagendam antes de
  // reagendar o mesmo nome. As pausas vem depois: agendam e pausam no mesmo
  // arquivo. `cron.schedule` sobre um job existente nao o religa (pg_cron so
  // troca horario e comando).
  for (const { arquivo, sql } of migrations) {
    const r = lerMigration(sql);
    semNome += r.unschedule_sem_nome;
    alterSemNome += r.alter_job_sem_nome;
    for (const nome of r.removidos) {
      if (ativos.delete(nome)) removidos.set(nome, arquivo);
    }
    for (const job of r.agendados) {
      removidos.delete(job.nome);
      const pausa = ativos.get(job.nome)?.desativado_por;
      ativos.set(job.nome, { ...job, migration: arquivo, ...(pausa && { desativado_por: pausa }) });
    }
    for (const { nome, ativo } of r.alterados) {
      const job = ativos.get(nome);
      if (!job) continue;
      if (ativo) delete job.desativado_por;
      else job.desativado_por = arquivo;
    }
  }

  const jobs = [...ativos.values()].sort((a, b) => a.nome.localeCompare(b.nome));

  return {
    ativos: jobs.filter((j) => !j.desativado_por),
    desativados: jobs.filter((j) => j.desativado_por),
    desagendados: [...removidos.entries()]
      .map(([nome, migration]) => ({ nome, migration }))
      .sort((a, b) => a.nome.localeCompare(b.nome)),
    unschedule_sem_nome: semNome,
    alter_job_sem_nome: alterSemNome,
  };
}
