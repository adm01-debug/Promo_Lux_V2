import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Item 3 do mapa de reverificacao.
 *
 * `public.assert_service_or_admin()` existia desde 2026-07-21 e nunca era
 * chamado. As funcoes de manutencao usavam
 *   IF auth.uid() IS NOT NULL AND NOT has_role(auth.uid(), 'admin')
 * que so protege enquanto o GRANT estiver certo -- e um usuario logado comum
 * executava manutencao privilegiada. A migration 20261206120000 revoga o
 * EXECUTE de 28 funcoes e leva o helper para as que a UI usa.
 */

const RAIZ = join(__dirname, "..", "..", "..");
const MIGRATIONS = join(RAIZ, "migrations");

const ESPERADAS = [
  "pg_columns_for_insert(text)",
  "purge_dead_letter(integer,integer)",
  "capture_dlq_health_snapshots()",
  "capture_web_dlq_health_snapshots()",
  "prune_dlq_health_snapshots()",
  "prune_api_latency_snapshots()",
  "capture_api_latency_snapshots(integer)",
  "evaluate_api_latency_alerts(integer,integer,integer)",
  "capture_circuit_breaker_snapshots()",
  "evaluate_circuit_breaker_alerts()",
  "evaluate_dlq_alerts(integer,integer,integer)",
  "claim_scrape_tasks(integer,text)",
  "claim_web_scrape_tasks(integer,text)",
  "fail_scrape_task(uuid,text,boolean)",
  "complete_scrape_task(uuid)",
  "defer_scrape_task(uuid,integer,text)",
  "fail_web_scrape_task(uuid,text,boolean,text)",
  "complete_web_scrape_task(uuid,uuid)",
  "defer_web_scrape_task(uuid,integer,text)",
  "evaluate_partition_policies()",
  "claim_instagram_tasks(uuid,integer,text)",
  "prune_cron_job_run_details(integer,integer)",
  "prune_qa_reaper_runs(integer)",
  "prune_scheduled_report_runs(integer)",
  "capture_instagram_dlq_health_snapshots()",
  "prune_db_health_snapshots(integer)",
  "prune_circuit_breaker_snapshots(integer)",
  "refresh_org_scores(uuid)",
];

const sql = readFileSync(
  join(MIGRATIONS, "20261206120000_guard_centralizado_aplicado.sql"),
  "utf8",
);

/**
 * As quatro RPCs da UI sao revogadas dentro de um `EXECUTE '...'` condicional
 * (guard de idempotencia), entao aparecem com aspas simples e sem `;` final.
 */
function revogadas(conteudo: string): string[] {
  return [
    ...conteudo.matchAll(
      /REVOKE EXECUTE ON FUNCTION public\.([^\s]+)\s+FROM[^;']*;?/g,
    ),
  ].map((m) => m[1]);
}

describe("guard centralizado do banco", () => {
  it("revoga exatamente as 28 funcoes de manutencao", () => {
    const alvos = revogadas(sql).sort();
    for (const esperada of ESPERADAS) {
      expect(alvos, esperada).toContain(esperada);
    }
    expect(alvos).toHaveLength(28);
  });

  it("toda revogacao tira tambem PUBLIC, anon e authenticated", () => {
    const statements = [
      ...sql.matchAll(/REVOKE EXECUTE ON FUNCTION public\.[^;']*;?/g),
    ].map((m) => m[0]);
    expect(statements).toHaveLength(28);
    for (const s of statements) {
      expect(s).toContain("FROM PUBLIC, anon, authenticated");
    }
  });

  it("as quatro RPCs da UI so sao revogadas quando ainda nao foram liberadas", () => {
    // guard de idempotencia: se a 20261207280000 ja liberou as quatro, o
    // REVOKE nao roda de novo -- era isso que derrubava as telas a cada replay.
    const bloco = sql.slice(
      sql.indexOf("DO $$"),
      sql.indexOf("$$;", sql.indexOf("DO $$")),
    );
    expect(bloco).toContain("IF v_liberadas = 4 THEN");
    expect(bloco).toContain("REVOKE de authenticated preservado");
    for (const fn of [
      "pg_columns_for_insert(text)",
      "purge_dead_letter(integer,integer)",
      "evaluate_partition_policies()",
      "refresh_org_scores(uuid)",
    ]) {
      expect(bloco, fn).toContain(
        `EXECUTE 'REVOKE EXECUTE ON FUNCTION public.${fn}`,
      );
    }
  });

  it("as funcoes usadas pela UI passam a chamar o helper", () => {
    const chamam = [
      ...sql.matchAll(/PERFORM public\.assert_service_or_admin\(\)/g),
    ];
    expect(chamam).toHaveLength(2);
    expect(sql).toContain("FUNCTION public.pg_catalog_rls_tables()");
    expect(sql).toContain(
      "FUNCTION public.pg_net_health(_window_hours integer",
    );
    expect(sql).not.toContain(
      "PERFORM public.assert_service_or_admin();\n IF auth.uid() IS NOT NULL",
    );
  });

  it("nenhuma migration posterior da pasta ressuscita o padrao fragil", () => {
    const esta = "20261206120000_guard_centralizado_aplicado.sql";
    const posterior = readdirSync(MIGRATIONS)
      .filter((f) => f.endsWith(".sql") && f > esta)
      .sort();
    for (const arquivo of posterior) {
      const conteudo = readFileSync(join(MIGRATIONS, arquivo), "utf8");
      // Remove os blocos $$ ... $$ de funcao? Nao: o padrao fragil so e perigoso
      // dentro do corpo de uma funcao. Aqui basta ignorar linhas de COMMENT.
      const semComentarios = conteudo
        .split("\n")
        .filter(
          (l) => !l.trimStart().startsWith("--") && !l.includes("COMMENT ON"),
        )
        .join("\n");
      expect(semComentarios, arquivo).not.toMatch(
        /auth\.uid\(\)\s+IS\s+NOT\s+NULL\s+AND\s+NOT\s+public\.has_role/,
      );
    }
  });
});
