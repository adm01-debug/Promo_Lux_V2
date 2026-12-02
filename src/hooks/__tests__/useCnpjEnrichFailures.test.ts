import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook } from "@testing-library/react";

/**
 * Guarda da etapa 270 — motivo de uma empresa nao ter sido enriquecida.
 *
 * O ponto delicado e o casamento do CNPJ: `cnpj_enrich_queue.cnpj` tem check
 * de 14 digitos, mas `companies.cnpj` e texto livre (achado G20-1). O hook
 * precisa achar a empresa tanto quando o cadastro esta com mascara quanto sem,
 * e ainda assim mostrar o motivo quando nao achar empresa nenhuma.
 */

type QueryOptions = { queryKey: unknown[]; queryFn?: () => Promise<unknown> };

const state = vi.hoisted(() => ({
  captured: [] as QueryOptions[],
  fila: { data: [] as unknown[], error: null as unknown },
  empresas: { data: [] as unknown[], error: null as unknown },
  statusFiltrados: [] as unknown[],
  cnpjsConsultados: [] as unknown[],
}));

vi.mock("@tanstack/react-query", () => ({
  useQuery: (options: QueryOptions) => {
    state.captured.push(options);
    return { data: undefined, isLoading: true, isError: false, error: null };
  },
}));

vi.mock("@/contexts/active-org-context", () => ({
  useActiveOrganization: () => ({ activeOrgId: "org-1", activeOrg: null, setActive: () => undefined }),
}));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: () => {
      const b: Record<string, unknown> = {};
      b.select = () => b;
      b.in = (_col: string, valores: unknown[]) => {
        state.statusFiltrados = valores;
        return b;
      };
      b.order = () => b;
      b.limit = () => Promise.resolve(state.fila);
      return b;
    },
  },
}));

vi.mock("@/integrations/supabase/withOrg", () => ({
  db: {
    from: () => {
      const b: Record<string, unknown> = {};
      b.select = () => b;
      b.in = (_col: string, valores: unknown[]) => {
        state.cnpjsConsultados = valores;
        return Promise.resolve(state.empresas);
      };
      return b;
    },
  },
}));

import { useCnpjEnrichFailures, type CnpjEnrichFailure } from "@/hooks/useCnpjEnrichFailures";

const LINHA = {
  id: "q1",
  cnpj: "11222333000181",
  status: "failed",
  last_error: "429 Too Many Requests",
  attempts: 3,
  max_attempts: 5,
  updated_at: "2026-12-01T10:00:00Z",
};

beforeEach(() => {
  state.captured.length = 0;
  state.fila = { data: [], error: null };
  state.empresas = { data: [], error: null };
  state.statusFiltrados = [];
  state.cnpjsConsultados = [];
});

async function rodar(): Promise<CnpjEnrichFailure[]> {
  renderHook(() => useCnpjEnrichFailures());
  const options = state.captured[state.captured.length - 1];
  return (await options.queryFn!()) as CnpjEnrichFailure[];
}

describe("useCnpjEnrichFailures", () => {
  it("lista apenas o que terminou sem dados, nao o que ainda esta na fila", async () => {
    await rodar();
    expect(state.statusFiltrados).toEqual(["failed", "not_found"]);
  });

  it("nao consulta empresas quando a fila nao tem falha", async () => {
    const lista = await rodar();
    expect(lista).toEqual([]);
    expect(state.cnpjsConsultados).toEqual([]);
  });

  it("procura o CNPJ com e sem mascara, porque companies.cnpj e texto livre", async () => {
    state.fila = { data: [LINHA], error: null };
    await rodar();
    expect(state.cnpjsConsultados).toEqual(["11222333000181", "11.222.333/0001-81"]);
  });

  it("casa a empresa cadastrada com mascara", async () => {
    state.fila = { data: [LINHA], error: null };
    state.empresas = {
      data: [{ id: "c1", name: "Padaria Teste", cnpj: "11.222.333/0001-81" }],
      error: null,
    };
    const [item] = await rodar();
    expect(item.companyName).toBe("Padaria Teste");
    expect(item.companyId).toBe("c1");
    expect(item.cnpjFormatted).toBe("11.222.333/0001-81");
  });

  it("mostra o motivo mesmo sem empresa cadastrada na organizacao", async () => {
    state.fila = { data: [LINHA], error: null };
    const [item] = await rodar();
    expect(item.companyName).toBeNull();
    expect(item.lastError).toBe("429 Too Many Requests");
    expect(item.attempts).toBe(3);
  });

  it("propaga erro da fila em vez de mostrar lista vazia", async () => {
    state.fila = { data: [], error: new Error("rls") };
    renderHook(() => useCnpjEnrichFailures());
    const options = state.captured[state.captured.length - 1];
    await expect(options.queryFn!()).rejects.toThrow("rls");
  });
});
