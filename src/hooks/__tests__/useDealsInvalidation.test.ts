import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Etapa 110 (G29-3): a chave das queries de negocio inclui a organizacao ativa
 * (`["deals", user?.id, activeOrgId]`). O React Query casa chave por PREFIXO,
 * entao invalidar `["deals", user?.id]` NAO alcanca a lista da tela -- quem tem
 * duas empresas criava o negocio e a tela continuava mostrando a lista velha.
 */
const source = readFileSync(resolve(__dirname, "../useDeals.ts"), "utf8");

describe("useDeals -- invalidacao respeita a organizacao ativa (etapa 110)", () => {
  it("nao invalida com a chave curta sem a organizacao", () => {
    const curtas =
      source.match(/queryKey: \["(deals|deal_stages)", user\?\.id\]/g) ?? [];
    expect(curtas).toEqual([]);
  });

  it("a criacao de negocio passa pelo wrapper de organizacao", () => {
    expect(source).toContain('invalidateQueries({ queryKey: ["deals"] })');
  });

  it("a leitura espera a organizacao ativa estar resolvida", () => {
    // A demo (J8) libera a leitura sem organizacao de proposito; fora dela a
    // regra da etapa 110 continua igual.
    expect(source).toContain("enabled: isDemoMode || (!!user && !!activeOrgId)");
  });
});
