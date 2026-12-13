import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { buildContactProps, normalizarAcao, partirNomeCompleto } from "../mapeamento";

/**
 * G6 — contatos no HubSpot e sincronizacao bidirecional.
 *
 * Dois riscos cobertos aqui: (1) criar contato duplicado a cada execucao,
 * porque o HubSpot recusa dois contatos com o mesmo e-mail; (2) o pull
 * sobrescrever registro local por homonimo em vez de casar pelo id guardado.
 */
const fonte = readFileSync(join(__dirname, "..", "index.ts"), "utf8");

const migrationContatos = readFileSync(
  join(__dirname, "..", "..", "..", "..", "supabase", "migrations", "20261213183000_stakeholders_mapeados_ao_hubspot.sql"),
  "utf8",
);
const migrationCron = readFileSync(
  join(__dirname, "..", "..", "..", "..", "supabase", "migrations", "20261213190000_cron_sync_crm_diario.sql"),
  "utf8",
);

describe("mapeamento de contato", () => {
  it("quebra o nome completo em firstname/lastname", () => {
    expect(partirNomeCompleto("Ana Maria Souza")).toEqual({ firstname: "Ana", lastname: "Maria Souza" });
    expect(partirNomeCompleto("Ana")).toEqual({ firstname: "Ana" });
    expect(partirNomeCompleto("   ")).toEqual({});
    expect(partirNomeCompleto(null)).toEqual({});
  });

  it("normaliza o e-mail e mantem os campos que o HubSpot usa", () => {
    expect(
      buildContactProps({
        full_name: "Ana Maria Souza",
        email: "  Ana@Empresa.COM ",
        phone: "+55 11 99999-0000",
        role: "Diretora de Marketing",
        linkedin_url: "https://linkedin.com/in/ana",
      }),
    ).toEqual({
      email: "ana@empresa.com",
      firstname: "Ana",
      lastname: "Maria Souza",
      phone: "+55 11 99999-0000",
      jobtitle: "Diretora de Marketing",
      hs_linkedin_url: "https://linkedin.com/in/ana",
    });
  });

  it("nao envia propriedade vazia (o HubSpot apagaria o dado la)", () => {
    const props = buildContactProps({ full_name: "Ana", email: "ana@x.com", phone: "", role: null });
    expect(props).toEqual({ email: "ana@x.com", firstname: "Ana" });
  });
});

describe("acao pedida", () => {
  it("aceita pull e both", () => {
    expect(normalizarAcao("pull")).toBe("pull");
    expect(normalizarAcao(" BOTH ")).toBe("both");
  });

  it("qualquer outra coisa cai no push historico", () => {
    for (const entrada of [undefined, null, "", "delete", 1, {}]) {
      expect(normalizarAcao(entrada)).toBe("push");
    }
  });
});

describe("sincronizacao de contatos", () => {
  it("reaproveita o id guardado antes de procurar por e-mail", () => {
    expect(fonte).toContain("crm/v3/objects/contacts/${existente}");
    expect(fonte).toContain("crm/v3/objects/contacts/search");
    expect(fonte).toContain('propertyName: "email"');
    expect(fonte).toContain('operator: "EQ"');
  });

  it("liga o contato a empresa do HubSpot e guarda o id local", () => {
    expect(fonte).toContain("contact_to_company");
    expect(fonte).toContain('.from("stakeholders")');
    expect(fonte).toContain("hubspot_id: hs_id");
  });

  it("nao envia contato sem e-mail", () => {
    expect(fonte).toContain("sem_email");
  });
});

describe("pull bidirecional", () => {
  it("le o que mudou no CRM desde a ultima sincronizacao", () => {
    expect(fonte).toContain("hs_lastmodifieddate");
    expect(fonte).toContain("last_synced_at");
  });

  it("casa pelo id guardado, nunca por nome", () => {
    expect(fonte).toContain('.eq("hubspot_id", String(empresa.id))');
    expect(fonte).toContain('.eq("hubspot_id", String(negocio.id))');
  });

  it("nao traduz dealstage do CRM para a etapa interna do LUX", () => {
    const trechoPull = fonte.slice(fonte.indexOf("async function puxarDoHubSpot"));
    expect(trechoPull.slice(0, trechoPull.indexOf("return out;"))).not.toContain("status:");
  });
});

describe("DDL e cron", () => {
  it("adiciona hubspot_id nos contatos com indice unico por organizacao", () => {
    expect(migrationContatos).toContain("ADD COLUMN IF NOT EXISTS hubspot_id text");
    expect(migrationContatos).toContain("stakeholders_org_hubspot_id_uk");
    expect(migrationContatos).toContain("WHERE hubspot_id IS NOT NULL");
  });

  it("agenda a sincronizacao diaria dos tres CRMs, sem nascer quebrada", () => {
    expect(migrationCron).toContain("crm-sync-diario");
    expect(migrationCron).toContain("'hubspot', 'salesforce', 'pipedrive'");
    expect(migrationCron).toContain("'both'");
    expect(migrationCron).toContain("SUPABASE_SERVICE_ROLE_KEY");
    expect(migrationCron).toContain("cron.unschedule('crm-sync-diario')");
  });
});