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
