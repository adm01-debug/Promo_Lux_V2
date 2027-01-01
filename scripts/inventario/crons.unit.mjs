// Testes do leitor de agendamentos (scripts/inventario/crons.mjs).
// Rode: node --test scripts/inventario/crons.unit.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { lerMigration, estadoLiquido, alvoDoComando, nomesEmPredicado, semComentarios } from "./crons.mjs";

test("le cron.schedule escrito em varias linhas (o falso negativo da auditoria)", () => {
  const sql = `select cron.schedule(\n  'send-scheduled-reports-hourly',\n  '7 * * * *',\n  $$ SELECT net.http_post(url := 'https://x.supabase.co/functions/v1/send-scheduled-reports'); $$\n);`;
  const r = lerMigration(sql);
  assert.equal(r.agendados.length, 1);
  assert.deepEqual(r.agendados[0], {
    nome: "send-scheduled-reports-hourly",
    expressao: "7 * * * *",
    alvo: { tipo: "edge_function", nome: "send-scheduled-reports" },
  });
});

test("ignora cron.schedule citado em comentario", () => {
  const sql = "-- cron.schedule('nao-existe', '* * * * *', $$ select 1 $$);\nselect 1;";
  assert.equal(lerMigration(sql).agendados.length, 0);
  assert.equal(semComentarios(sql).includes("nao-existe"), false);
});

test("resolve unschedule por variavel a partir do predicado jobname", () => {
  const sql = `do $$ declare v bigint; begin
    select jobid into v from cron.job where jobname = 'latency-alerts-15min';
    perform cron.unschedule(v);
  end $$;`;
  const r = lerMigration(sql);
  assert.deepEqual(r.removidos, ["latency-alerts-15min"]);
  assert.equal(r.unschedule_sem_nome, 0);
});

test("resolve unschedule em laco com jobname in (...)", () => {
  assert.deepEqual(nomesEmPredicado("where j.jobname in (\n'a-1',\n'b-2'\n)"), ["a-1", "b-2"]);
});

test("conta unschedule sem nome literal nenhum", () => {
  const sql = "do $$ declare r record; begin for r in select jobid from cron.job where command ilike '%x%' loop perform cron.unschedule(r.jobid); end loop; end $$;";
  assert.equal(lerMigration(sql).unschedule_sem_nome, 1);
});

test("alvo reconhece funcao SQL, inclusive com SELECT * FROM e varias chamadas", () => {
  assert.deepEqual(alvoDoComando("$$SELECT public.prune_a(90); SELECT public.prune_b(60);$$"), {
    tipo: "funcao_sql",
    nome: "prune_a",
    funcoes: ["prune_a", "prune_b"],
  });
  assert.equal(alvoDoComando("$$ SELECT * FROM public.fn_check(); $$").nome, "fn_check");
});

test("estado liquido: ultima migration que cita o nome manda", () => {
  const estado = estadoLiquido([
    { arquivo: "1.sql", sql: "select cron.schedule('j', '* * * * *', $$ select public.a(); $$);" },
    { arquivo: "2.sql", sql: "select cron.schedule('j', '0 3 * * *', $$ select public.a(); $$);" },
    { arquivo: "3.sql", sql: "select cron.schedule('k', '* * * * *', $$ select public.b(); $$);" },
    { arquivo: "4.sql", sql: "select cron.unschedule('k');" },
  ]);
  assert.deepEqual(estado.ativos.map((j) => [j.nome, j.expressao, j.migration]), [["j", "0 3 * * *", "2.sql"]]);
  assert.deepEqual(estado.desagendados, [{ nome: "k", migration: "4.sql" }]);
});

test("remocao e reagendamento no mesmo arquivo deixam o job ativo", () => {
  const estado = estadoLiquido([
    { arquivo: "1.sql", sql: "select cron.schedule('j', '* * * * *', $$ select public.a(); $$);" },
    {
      arquivo: "2.sql",
      sql: "select cron.unschedule('j'); select cron.schedule('j', '5 * * * *', $$ select public.a(); $$);",
    },
  ]);
  assert.deepEqual(estado.ativos.map((j) => j.expressao), ["5 * * * *"]);
  assert.equal(estado.desagendados.length, 0);
});

test("alter_job pausa e religa pelo nome, sem remover o agendamento", () => {
  const agenda = (n) => `select cron.schedule('${n}', '* * * * *', $$ select public.a(); $$);`;
  const pausa = (n, v) =>
    `select cron.alter_job((select jobid from cron.job where jobname = '${n}'), active := ${v});`;
  const migrations = [
    { arquivo: "1.sql", sql: `${agenda("j")} ${agenda("k")}` },
    { arquivo: "2.sql", sql: `${pausa("j", false)} ${pausa("k", false)}` },
    // Reagendar sem unschedule nao religa; unschedule + schedule cria um job novo, ativo.
    { arquivo: "3.sql", sql: `${agenda("j")} select cron.unschedule('k'); ${agenda("k")}` },
  ];
  const estado = estadoLiquido(migrations);
  assert.deepEqual(estado.ativos.map((j) => j.nome), ["k"]);
  assert.deepEqual(estado.desativados.map((j) => [j.nome, j.desativado_por]), [["j", "2.sql"]]);
  const religado = estadoLiquido([...migrations, { arquivo: "4.sql", sql: pausa("j", true) }]);
  assert.deepEqual(religado.desativados, []);
});

test("alter_job em laco pega os nomes do array; sem active nao muda nada", () => {
  const sql = `do $p$ declare n text; r record; begin
    if to_regprocedure('cron.alter_job(bigint,text,text,text,text,boolean)') is null then return; end if;
    foreach n in array array['a-1', 'b-2'] loop
      for r in execute 'select jobid from cron.job where jobname = $1' using n loop
        perform cron.alter_job(r.jobid, active := false);
      end loop;
    end loop;
  end $p$;`;
  const r = lerMigration(sql);
  assert.deepEqual(r.alterados, [{ nome: "a-1", ativo: false }, { nome: "b-2", ativo: false }]);
  assert.equal(r.alter_job_sem_nome, 0);
  assert.deepEqual(lerMigration("select cron.alter_job(1, command := 'select 1');").alterados, []);
});
