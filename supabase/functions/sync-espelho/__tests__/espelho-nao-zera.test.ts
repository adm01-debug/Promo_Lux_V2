import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Decisao do dono em 2026-12-07: a origem e a fonte unica e o LUX guarda copia
 * somente-leitura. As tres coisas que nao podem regredir sem alguem notar:
 *
 *  1. sync sem credencial falha alto, em vez de "sincronizar zero linhas" e
 *     parecer que a origem esta vazia;
 *  2. falha no meio NAO avanca last_synced_at - a copia anterior continua
 *     valida e a tela mostra a idade dela;
 *  3. nada e apagado do espelho: nem DELETE, nem "marcar tudo como removido".
 *     Exclusao so vem quando a origem diz que a linha sumiu.
 */
const fonte = readFileSync(join(__dirname, "..", "index.ts"), "utf8");

const migration = readFileSync(
  join(
    __dirname,
    "..",
    "..",
    "..",
    "migrations",
    "20261207260000_espelho_contatos_da_origem.sql",
  ),
  "utf8",
);

describe("sync do espelho", () => {
  it("recusa rodar sem a credencial da origem", () => {
    expect(fonte).toMatch(
      /SINGU_SECRET_KEY ausente[\s\S]{0,80}nao pode rodar sem credencial/,
    );
    expect(fonte).toMatch(/DP_SECRET_KEY ausente/);
  });

  it("so avanca last_synced_at quando o sync termina inteiro", () => {
    expect(fonte).toContain(
      'if (status === "ok") patch.last_synced_at = agora;',
    );
  });

  it("nao apaga linha do espelho", () => {
    expect(fonte).not.toMatch(/\.delete\(\)/);
    expect(fonte).not.toMatch(/truncate/i);
  });

  it("só usa upsert com a chave (origem, id na origem)", () => {
    expect(fonte).toContain('onConflict: "origin_key,external_id"');
  });

  it("a tabela de espelho é somente-leitura para quem está logado", () => {
    expect(migration).toContain(
      "grant select on public.mirror_suppliers to authenticated;",
    );
    expect(migration).not.toMatch(
      /grant (insert|update|delete)[^;]*on public\.mirror_suppliers to authenticated/i,
    );
    expect(migration).toMatch(
      /revoke all on public\.mirror_suppliers from anon;/,
    );
  });

  it("só pede à origem coluna que a origem tem", () => {
    // Em 2026-12-12 o sync falhou inteiro com 42703: `suppliers`/`carriers` do
    // Singu não têm `raw_data`. O JSON deles é `spa_data`.
    expect(fonte).not.toMatch(/rest\/v1\/suppliers\?select=[^`]*raw_data/);
    expect(fonte).not.toMatch(/rest\/v1\/carriers\?select=[^`]*raw_data/);
    expect(fonte).toMatch(/rest\/v1\/suppliers\?select=[^`]*spa_data/);
    expect(fonte).toMatch(/rest\/v1\/carriers\?select=[^`]*spa_data/);
  });

  it("exclusão na origem vira marca, não DELETE", () => {
    expect(migration).toContain("removed_at");
    expect(migration).not.toMatch(/on delete cascade/i);
  });
});
