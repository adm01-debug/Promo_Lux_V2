import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

/**
 * GUARDA DO CONSENTIMENTO POR TITULAR (gap H16 / LGPD art. 8).
 *
 * Três coisas não podem regredir sem que este teste acuse:
 *   1. o disparo de campanha consulta a revogação de `marketing_email`;
 *   2. o titular sem registro continua liberado (default true) — o B2B atual
 *      não pode começar a bloquear por causa de uma tabela nova vazia;
 *   3. `consent_records` é append-only (sem policy de update/delete), porque a
 *      prova do art. 8 §1º não pode ser reescrita.
 */

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..", "..");

const fontePlana = (caminho: string) =>
  readFileSync(join(RAIZ, caminho), "utf8").replace(/\s+/g, " ");

const MIGRATION = "supabase/migrations/20261216020000_consentimento_por_titular_h16.sql";

describe("campaign-dispatch respeita o consentimento revogado", () => {
  const fonte = fontePlana("supabase/functions/campaign-dispatch/index.ts");

  it("consulta o estado vigente escopado pela org e pela finalidade de e-mail", () => {
    const trechos = fonte.split('.from("consentimento_atual")').slice(1);
    expect(trechos.length).toBe(1);
    const instrucao = trechos[0].split(";")[0];
    expect(instrucao).toContain('.eq("organization_id", campaign.organization_id)');
    expect(instrucao).toContain('.eq("finalidade", "marketing_email")');
    expect(instrucao).toContain('.eq("status", "revogado")');
    expect(instrucao).toContain('.in("subject_email", batchEmails)');
  });

  it("revogação encerra a sequência sem enviar e sem inflar opt-out", () => {
    const bloco = fonte.split("consentRevoked.has(")[1] ?? "";
    expect(bloco).toContain('_error: "consent_revoked"');
    // Não chama record_campaign_event: a prova de quem revogou já está em
    // consent_records; gravar "unsubscribe" aqui distorceria a métrica.
    expect(bloco.split("continue;")[0]).not.toContain("record_campaign_event");
  });
});

describe("regra padrão do consentimento não bloqueia quem nunca registrou", () => {
  const sql = fontePlana(MIGRATION);

  it("consentimento_permite devolve true quando não há evento", () => {
    expect(sql).toContain("create or replace function public.consentimento_permite");
    // coalesce(<último status: concedido?>, true) — o default é liberar.
    expect(sql.replace(/ /g, " ")).toContain("coalesce(");
    expect(sql).toContain("true");
    expect(sql).toContain("order by r.created_at desc, r.id desc");
  });

  it("consent_records é append-only: sem policy de update ou delete", () => {
    const policies = sql.split("create policy").slice(1);
    expect(policies.length).toBe(2);
    for (const p of policies) {
      const cabecalho = p.split(" on ")[0];
      expect(cabecalho).not.toContain("for update");
      expect(cabecalho).not.toContain("for delete");
    }
  });
});

describe("vocabulário da tela é o mesmo que o banco aceita", () => {
  const sql = fontePlana(MIGRATION);
  const hook = fontePlana("src/hooks/useConsentimento.ts");

  const listaLiteral = (bloco: string) => {
    const valores = [...bloco.matchAll(/'([a-z_]+)'/g)].map((m) => m[1]);
    return Array.from(new Set(valores)).sort();
  };

  it("FINALIDADES da UI = CHECK de finalidade da migration", () => {
    const check = sql.split("consent_records_finalidade_check")[1].split(")")[0];
    const blocoUi = hook.split("export const FINALIDADES = [")[1].split("] as const;")[0];
    const daUi = [...blocoUi.matchAll(/"([a-z_]+)"/g)].map((m) => m[1]).sort();
    expect(daUi).toEqual(listaLiteral(check));
  });
});
