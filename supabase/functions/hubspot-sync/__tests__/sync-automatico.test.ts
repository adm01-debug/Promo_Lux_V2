import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * O sync de CRM passou a rodar sozinho a cada 6h
 * (`20261213190000_cron_sync_crm_diario.sql` -> job `crm-sync-6h`), absorvendo
 * o cron da PR #606. Sem paginacao, cada rodada relia sempre as mesmas 100
 * empresas / 200 negocios e o resto da base nunca chegava ao CRM -- o job
 * pareceria saudavel e o cliente reclamaria de dado velho.
 */
const fonte = readFileSync(join(__dirname, "..", "index.ts"), "utf8");

const migration = readFileSync(
  join(__dirname, "..", "..", "..", "..", "supabase", "migrations", "20261213190000_cron_sync_crm_diario.sql"),
  "utf8",
);

describe("sync automatico", () => {
  it("agenda o job de 6 em 6 horas", () => {
    expect(migration).toContain("'crm-sync-6h'");
    expect(migration).toContain("'40 */6 * * *'");
  });

  it("dispara so para organizacao com integracao habilitada", () => {
    expect(migration).toContain("where enabled");
    expect(migration).toContain("'org_id', organization_id");
  });

  it("resolve a chave no vault em vez de versionar segredo", () => {
    expect(migration).toContain("vault.decrypted_secrets");
    expect(migration).not.toContain("eyJhbGciOi");
  });

  it("nao deixa dois agendadores disputando a mesma fila", () => {
    expect(migration).toContain("'hubspot-sync-6h'");
    expect(migration).toContain("command ilike '%enfileirar_sync_hubspot%'");
  });

  it("pagina as empresas em vez de travar no primeiro lote", () => {
    expect(fonte).toContain(".range(offset, offset + PAGINA - 1)");
    expect(fonte).not.toContain('.limit(100)');
  });

  it("pagina os negocios em vez de travar no primeiro lote", () => {
    expect(fonte).toContain(".range(offset, offset + PAGINA_NEGOCIOS - 1)");
    expect(fonte).not.toContain('.limit(200)');
  });
});