import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Item 39 do mapa 08-reverificacao-2026-12-05: negocios passam a ir para o
 * HubSpot. O risco que estes testes cobrem e o unico que importa aqui:
 * duplicar negocio a cada execucao.
 *
 * Sem chave natural (negocio nao tem dominio), o pareamento tem que ser pelo
 * id que o sistema guarda. Estes testes falham se alguem trocar esse caminho
 * por um "sempre cria".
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
    "20261207003000_deals_mapeados_ao_hubspot.sql",
  ),
  "utf8",
);

describe("sincronizacao de negocios", () => {
  it("usa o id guardado em hubspot_id para atualizar em vez de criar", () => {
    expect(fonte).toContain("crm/v3/objects/deals/${existente}");
    expect(fonte).toContain('method: "PATCH"');
  });

  it("procura por dealname antes de criar quando ainda nao tem id", () => {
    expect(fonte).toContain("crm/v3/objects/deals/search");
    expect(fonte).toContain('propertyName: "dealname"');
  });

  it("salva o id devolvido pelo HubSpot no negocio local", () => {
    expect(fonte).toContain("update({ hubspot_id: hs_id })");
  });

  it("liga o negocio a empresa no HubSpot", () => {
    expect(fonte).toContain("/associations/companies/");
    expect(fonte).toContain("deal_to_company");
  });

  it("recria o negocio quando ele foi apagado no HubSpot (404)", () => {
    expect(fonte).toContain("patch.status !== 404");
  });

  it("devolve o resultado dos negocios na resposta", () => {
    expect(fonte).toContain("deals: dealsResults");
  });
});

describe("coluna de mapeamento", () => {
  it("cria deals.hubspot_id", () => {
    expect(migration).toContain(
      "ALTER TABLE public.deals ADD COLUMN IF NOT EXISTS hubspot_id text",
    );
  });

  it("impede dois negocios locais apontando para o mesmo negocio externo", () => {
    expect(migration).toContain(
      "CREATE UNIQUE INDEX IF NOT EXISTS deals_org_hubspot_id_uk",
    );
    expect(migration).toContain("WHERE hubspot_id IS NOT NULL");
  });
});
