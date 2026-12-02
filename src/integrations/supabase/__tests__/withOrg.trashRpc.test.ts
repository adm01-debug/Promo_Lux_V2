import { describe, it, expect, beforeEach, vi } from "vitest";

/**
 * Etapa 130 (achado G20-4): a politica de leitura das tabelas com `deleted_at`
 * passou a exigir `deleted_at IS NULL`, entao a lixeira NAO pode mais ler a
 * tabela direto -- medido em Postgres 16: com a politica filtrada, o
 * `UPDATE ... WHERE id = $1` da restauracao afeta zero linhas, porque o
 * Postgres aplica as politicas de SELECT quando o comando tem WHERE sobre
 * colunas da tabela.
 *
 * Esta guarda prova que `db.trash`, `db.restore` e `db.hardDelete` passam
 * pelas funcoes de administrador (`lixeira_*`), com a organizacao ativa e a
 * coluna de rotulo certa, e que nenhuma delas sai sem organizacao ativa.
 */

const { rpc, rpcCalls, fromCalls } = vi.hoisted(() => {
  const chamadasRpc: Array<[string, Record<string, unknown>]> = [];
  const chamadasFrom: string[] = [];
  return {
    rpcCalls: chamadasRpc,
    fromCalls: chamadasFrom,
    rpc: vi.fn((fn: string, args: Record<string, unknown>) => {
      chamadasRpc.push([fn, args]);
      return Promise.resolve({ data: [], error: null });
    }),
  };
});

vi.mock("../client", () => ({
  supabase: {
    rpc,
    from: (table: string) => {
      fromCalls.push(table);
      const b: Record<string, unknown> = {};
      for (const m of ["select", "eq", "is", "not", "update", "delete", "order"]) {
        b[m] = () => b;
      }
      return b;
    },
  },
}));

import { db, setActiveOrgId, setOrgErrorListener, MissingOrgContextError } from "../withOrg";

const ORG = "33333333-3333-3333-3333-333333333333";

beforeEach(() => {
  rpcCalls.length = 0;
  fromCalls.length = 0;
  rpc.mockClear();
  setActiveOrgId(null);
  setOrgErrorListener(null);
});

describe("lixeira passa pelas funcoes de administrador", () => {
  it("db.trash chama lixeira_listar com org, tabela e coluna de rotulo", async () => {
    setActiveOrgId(ORG);
    await db.trash("deals");
    expect(rpcCalls).toEqual([
      [
        "lixeira_listar",
        { _org_id: ORG, _tabela: "deals", _coluna_rotulo: "title", _limite: 200 },
      ],
    ]);
    expect(fromCalls).toEqual([]);
  });

  it("db.restore chama lixeira_restaurar e nao escreve na tabela", async () => {
    setActiveOrgId(ORG);
    await db.restore("companies", "11111111-1111-1111-1111-111111111111");
    expect(rpcCalls).toEqual([
      [
        "lixeira_restaurar",
        { _org_id: ORG, _tabela: "companies", _id: "11111111-1111-1111-1111-111111111111" },
      ],
    ]);
    expect(fromCalls).toEqual([]);
  });

  it("db.hardDelete chama lixeira_excluir_definitivo", async () => {
    setActiveOrgId(ORG);
    await db.hardDelete("api_keys", "22222222-2222-2222-2222-222222222222");
    expect(rpcCalls[0][0]).toBe("lixeira_excluir_definitivo");
    expect(rpcCalls[0][1]).toEqual({
      _org_id: ORG,
      _tabela: "api_keys",
      _id: "22222222-2222-2222-2222-222222222222",
    });
  });

  it("sem organizacao ativa nenhuma das tres sai", async () => {
    await expect(db.trash("companies")).rejects.toBeInstanceOf(MissingOrgContextError);
    await expect(db.restore("companies", "x")).rejects.toBeInstanceOf(MissingOrgContextError);
    await expect(db.hardDelete("companies", "x")).rejects.toBeInstanceOf(MissingOrgContextError);
    expect(rpcCalls).toEqual([]);
  });
});
