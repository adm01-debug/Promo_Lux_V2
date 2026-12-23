import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * G6 / R3.6: o pull do HubSpot casa a empresa por `companies.hubspot_id`.
 * Antes desta correcao o push gravava o id em negocios e contatos, mas nao em
 * empresas -- entao o pull nunca achava nenhuma empresa para atualizar e a
 * sincronizacao seguia so de ida, mesmo com o codigo do pull no lugar.
 */
const fonte = readFileSync(join(__dirname, "..", "index.ts"), "utf8");

const migration = readFileSync(
  join(
    __dirname,
    "..",
    "..",
    "..",
    "..",
    "supabase",
    "migrations",
    "20261223030000_vinculo_externo_das_empresas_por_crm.sql",
  ),
  "utf8",
);

describe("vinculo da empresa com o HubSpot", () => {
  it("o push grava o hubspot_id da empresa logo depois do upsert", () => {
    const trecho = fonte.slice(
      fonte.indexOf("const { hs_id, action } = await upsertHubSpotCompany"),
    );
    expect(trecho.slice(0, 900)).toContain(".update({ hubspot_id: hs_id })");
    expect(trecho.slice(0, 900)).toContain('.eq("organization_id", orgId!)');
  });

  it("a migration cria a coluna que o pull usa", () => {
    expect(migration).toContain("add column if not exists hubspot_id text");
    expect(migration).toContain("add column if not exists salesforce_id text");
    expect(migration).toContain("add column if not exists pipedrive_id text");
  });

  it("o cron pede as duas maos para os tres provedores", () => {
    const cron = readFileSync(
      join(
        __dirname,
        "..",
        "..",
        "..",
        "..",
        "supabase",
        "migrations",
        "20261213190000_cron_sync_crm_diario.sql",
      ),
      "utf8",
    );
    expect(cron).toContain("jsonb_build_object('action', 'both')");
    expect(cron).not.toContain("when provider = 'hubspot'");
  });
});
