/* eslint-disable react-hooks/rules-of-hooks -- os hooks sao chamados dentro de `renderHook`; o lint nao reconhece o callback como componente */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook } from "@testing-library/react";

/**
 * Guarda da etapa 268 — "exibindo X de Y" nas listas paginadas no servidor.
 *
 * Estes tres hooks paginam com `.range()` e detectam `hasMore` buscando uma
 * linha extra. Sem a contagem exata no mesmo request, a tela so sabe o tamanho
 * da pagina e o usuario nao tem como saber se esta vendo tudo (achado G19-1).
 * O teste falha se alguem remover o `{ count: "exact" }` ou o `total`.
 */

type QueryOptions = {
  queryKey: unknown[];
  enabled?: boolean;
  queryFn?: () => Promise<unknown>;
};

const state = vi.hoisted(() => {
  const dados = {
    captured: [] as QueryOptions[],
    /** Argumentos de cada `.select(...)` observado, na ordem. */
    selects: [] as unknown[][],
    /** Resposta da consulta principal. */
    resposta: { data: [] as unknown[], error: null as unknown, count: null as number | null },
    from: (_table: string) => ({}) as Record<string, unknown>,
  };
  const builder = (resultado: () => unknown) => {
    const b: Record<string, unknown> = {};
    const chain = () => b;
    b.select = (...args: unknown[]) => {
      dados.selects.push(args);
      return b;
    };
    b.eq = chain;
    b.in = () => Promise.resolve(resultado());
    b.order = chain;
    b.limit = chain;
    b.range = () => Promise.resolve(resultado());
    b.then = (onFulfilled: (v: unknown) => unknown) =>
      Promise.resolve(resultado()).then(onFulfilled);
    return b;
  };
  dados.from = (table: string) =>
    table === "profiles"
      ? builder(() => ({ data: [], error: null }))
      : builder(() => dados.resposta);
  return dados;
});

vi.mock("@tanstack/react-query", () => ({
  useQuery: (options: QueryOptions) => {
    state.captured.push(options);
    return { data: undefined, isLoading: true, isPending: true, error: null };
  },
  keepPreviousData: (previous: unknown) => previous,
}));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: { from: (table: string) => state.from(table) },
}));

vi.mock("@/integrations/supabase/withOrg", () => ({
  db: { from: (table: string) => state.from(table) },
  getActiveOrgId: () => "org-1",
}));

import { useEmailAccountAuditLog } from "@/hooks/useEmailAccountAuditLog";
import { useEmailSyncLog } from "@/hooks/useEmailSyncLog";
import { useMembershipAuditLogPaged } from "@/hooks/useMembershipAuditLog";

beforeEach(() => {
  state.captured.length = 0;
  state.selects.length = 0;
  state.resposta = { data: [], error: null, count: null };
});

/** Roda o `queryFn` do hook montado e devolve o resultado da pagina. */
async function rodar(hook: () => unknown) {
  renderHook(hook);
  const options = state.captured[state.captured.length - 1];
  expect(options.queryFn).toBeTypeOf("function");
  return (await options.queryFn!()) as Record<string, unknown>;
}

const CASOS: Array<{ nome: string; rodar: () => unknown; pageSize: number }> = [
  {
    nome: "auditoria de contas de e-mail",
    rodar: () => useEmailAccountAuditLog("org-1", 2, 25),
    pageSize: 25,
  },
  {
    nome: "historico de sincronizacao de e-mail",
    rodar: () => useEmailSyncLog("conta-1", 2, 20),
    pageSize: 20,
  },
  {
    nome: "auditoria de quadro da organizacao",
    rodar: () => useMembershipAuditLogPaged("org-1", 2, 50),
    pageSize: 50,
  },
];

describe("contagem total das listas paginadas (etapa 268)", () => {
  it.each(CASOS)("$nome pede a contagem exata ao servidor", async ({ rodar: hook }) => {
    await rodar(hook);
    // O primeiro select e o da lista; `profiles` so e consultado depois.
    expect(state.selects[0][1]).toEqual({ count: "exact" });
  });

  it.each(CASOS)("$nome devolve o total vindo do servidor", async ({ rodar: hook }) => {
    state.resposta = { data: [], error: null, count: 137 };
    const pagina = await rodar(hook);
    expect(pagina.total).toBe(137);
  });

  it.each(CASOS)(
    "$nome cai para o que foi carregado quando o servidor nao manda contagem",
    async ({ rodar: hook, pageSize }) => {
      state.resposta = {
        data: [{ id: "a", created_at: "2026-01-01T00:00:00Z", action: "update" }],
        error: null,
        count: null,
      };
      const pagina = await rodar(hook);
      // page 2 (0-indexada) → 2 * pageSize registros atras + 1 nesta pagina.
      expect(pagina.total).toBe(2 * pageSize + 1);
    },
  );
});
