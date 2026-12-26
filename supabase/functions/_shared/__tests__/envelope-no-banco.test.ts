/**
 * O corpo do webhook é montado em DOIS lugares: aqui no TypeScript
 * (`envelopeDoEvento`) e no banco (`public.webhook_envelope`, migration
 * `20261226021500_webhooks_contract_version.sql`), porque quem enfileira a
 * entrega é um trigger de Postgres.
 *
 * Dois lugares = dois contratos que podem divergir sem ninguém notar: bastaria
 * acrescentar uma chave de um lado só para o integrado receber corpos
 * diferentes conforme o evento tenha vindo do trigger ou de código. Este teste
 * compara as chaves dos dois lados e falha na divergência.
 *
 * Ele lê o SQL como texto de propósito: não há Postgres no `vitest`, e a
 * verificação de comportamento da migration foi feita contra um Postgres
 * descartável (ver o corpo da PR).
 */

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";

import { envelopeDoEvento, VERSOES_CONHECIDAS } from "../contrato-versao.ts";

const RAIZ = join(
  dirname(fileURLToPath(import.meta.url)),
  "..",
  "..",
  "..",
  "..",
);
const MIGRATION = join(
  RAIZ,
  "supabase",
  "migrations",
  "20261226021500_webhooks_contract_version.sql",
);

const sql = readFileSync(MIGRATION, "utf8");

/** Corpo da função do envelope, entre `AS $$` e o `$$;` que a fecha. */
const corpoDaFuncao = (() => {
  const inicio = sql.indexOf(
    "CREATE OR REPLACE FUNCTION public.webhook_envelope(",
  );
  const abre = sql.indexOf("AS $$", inicio) + "AS $$".length;
  return sql.slice(abre, sql.indexOf("$$;", abre));
})();

/** Os dois ramos do CASE: v2 antes do ELSE, v1 depois. */
const ramoV2 = corpoDaFuncao.slice(0, corpoDaFuncao.indexOf("ELSE"));
const ramoV1 = corpoDaFuncao.slice(corpoDaFuncao.indexOf("ELSE"));

/** Chaves do `jsonb_build_object` de um ramo, na ordem em que aparecem. */
function chavesDoRamo(trecho: string): string[] {
  return [...trecho.matchAll(/'([a-z_]+)',\s+(?:'v2'|_[a-z_]+)/g)].map(
    (m) => m[1],
  );
}

describe("envelope do webhook: TypeScript e banco dizem a mesma coisa", () => {
  const evento = {
    event: "companies.insert",
    data: { id: "1", name: "Padaria do Zé" },
    timestamp: "2026-12-26T02:15:00.000Z",
    delivery_id: "9f2c1d7e-4b6a-4c0d-8e1f-2a3b4c5d6e7f",
    organization_id: "22222222-2222-4222-8222-222222222222",
  };

  it("a migration existe e declara a função do envelope", () => {
    expect(sql).toContain(
      "CREATE OR REPLACE FUNCTION public.webhook_envelope(",
    );
    expect(sql).toContain("IMMUTABLE");
  });

  it.each(VERSOES_CONHECIDAS)("as chaves da %s batem", (versao) => {
    const doTs = Object.keys(envelopeDoEvento(versao, evento)).sort();
    const doBanco = chavesDoRamo(versao === "v2" ? ramoV2 : ramoV1).sort();
    expect(doBanco).toEqual(doTs);
  });

  it("a v1 continua com exatamente três chaves nos dois lados", () => {
    expect(Object.keys(envelopeDoEvento("v1", evento))).toHaveLength(3);
    expect(chavesDoRamo(ramoV1)).toHaveLength(3);
  });

  it("a coluna nasce em v1, para não trocar o contrato de quem já integra", () => {
    expect(sql).toMatch(
      /ADD COLUMN IF NOT EXISTS contract_version text NOT NULL DEFAULT 'v1'/,
    );
    expect(sql).toContain("check (contract_version in ('v1', 'v2'))");
  });

  it("o trigger monta um corpo por cadastro, dentro do laço", () => {
    const corpo = sql.slice(
      sql.indexOf("FUNCTION public.enqueue_webhook_event"),
    );
    // o id da entrega é gerado antes do INSERT porque a v2 o carrega no corpo
    expect(corpo).toContain("v_entrega := gen_random_uuid();");
    expect(corpo).toContain("SELECT id, contract_version FROM public.webhooks");
    expect(corpo).toContain(
      "public.webhook_envelope(wh.contract_version, v_entrega",
    );
  });

  it("o disparo de teste da API pública usa a mesma versão do cadastro", () => {
    const corpo = sql.slice(
      sql.indexOf("FUNCTION public.public_api_evento_disparar_teste"),
    );
    expect(corpo).toContain("public.webhook_envelope(");
    expect(corpo).toContain("a.contract_version");
  });
});
