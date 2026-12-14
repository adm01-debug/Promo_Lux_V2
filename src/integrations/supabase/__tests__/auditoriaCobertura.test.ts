import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

/**
 * TESTE DE SINCRONIA DA COBERTURA DE AUDITORIA (R1.6).
 *
 * A migration `20261214270000` anexa o gatilho de auditoria a um conjunto de
 * tabelas e o guard de CI `scripts/check-audit-triggers.sql` cobra exatamente
 * as mesmas tabelas. Se as duas listas divergirem, a cobertura cresce no banco
 * mas o CI não protege a regressão (ou o contrário, o CI falha sem migration).
 * A verdade aqui são os dois arquivos — sem banco e sem mock.
 */

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..", "..");

const MIGRATION = readFileSync(
  join(RAIZ, "supabase/migrations/20261214270000_auditoria_tabelas_negocio_r16.sql"),
  "utf8",
);
const GUARD = readFileSync(join(RAIZ, "scripts/sql/check-audit-triggers.sql"), "utf8");

function listaDaMigration(sql: string): string[] {
  const inicio = sql.indexOf("v_tabelas constant text[] := array[");
  const bloco = sql.slice(inicio, sql.indexOf("];", inicio));
  return [...bloco.matchAll(/'([a-z_]+)'/g)].map((m) => m[1]);
}

function listaDoGuard(sql: string): string[] {
  const inicio = sql.indexOf("expected_tables text[] := ARRAY[");
  const bloco = sql.slice(inicio, sql.indexOf("];", inicio));
  return [...bloco.matchAll(/'([a-z_]+)'/g)].map((m) => m[1]);
}

describe("cobertura de auditoria (R1.6)", () => {
  const novas = listaDaMigration(MIGRATION);
  const esperadas = listaDoGuard(GUARD);

  it("a migration anexa 43 tabelas de negócio, sem repetição", () => {
    expect(novas).toHaveLength(43);
    expect(new Set(novas).size).toBe(43);
  });

  it("toda tabela da migration está na lista que o CI cobra", () => {
    const faltando = novas.filter((t) => !esperadas.includes(t));
    expect(faltando).toEqual([]);
  });

  it("o guard também cobra as 19 tabelas que já tinham trilha (regressão)", () => {
    expect(esperadas).toHaveLength(62);
    for (const t of [
      "campaigns",
      "companies",
      "deals",
      "email_accounts",
      "organization_members",
      "scrape_jobs",
      "stakeholders",
      "user_roles",
      "workflow_runs",
      "workflows",
    ]) {
      expect(esperadas).toContain(t);
      expect(novas).not.toContain(t);
    }
  });

  it("usa a função tolerante, que não derruba escrita de tabela sem user_id", () => {
    expect(MIGRATION).toContain("execute function public.log_audit_event_safe()");
    expect(MIGRATION).not.toMatch(/execute function public\.log_audit_event\(\)/);
    expect(GUARD).toContain("p.proname IN ('log_audit_event', 'log_audit_event_safe', 'auditar_contato_lusha')");
  });

  it("rejeita tabela sem id uuid — audit_logs.record_id é uuid NOT NULL", () => {
    expect(MIGRATION).toContain("a.atttypid = 'uuid'::regtype");
    expect(MIGRATION).toContain("nao tem coluna id uuid");
  });

  it("função de anexo não é executável por anon nem authenticated", () => {
    expect(MIGRATION).toContain(
      "revoke all on function public.anexar_auditoria(text) from public, anon, authenticated",
    );
  });

  it("não audita audit_logs (recursão) nem tabelas de telemetria/fila", () => {
    expect(novas).not.toContain("audit_logs");
    for (const t of ["api_request_logs", "campaign_events", "notifications", "deal_activities", "api_rate_limits"]) {
      expect(novas).not.toContain(t);
    }
  });
});
