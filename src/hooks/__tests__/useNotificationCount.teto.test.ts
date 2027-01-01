import { describe, it, expect, vi, beforeEach } from "vitest";

type Resposta = { data: { id: string }[] | null; error: { message: string } | null; count?: number | null };
const respostas: Resposta[] = [];
let ultimaConsulta: { colunas: string; opcoes: unknown; filtros: [string, unknown][] } | null = null;
let opcoesQuery: Record<string, unknown> | null = null;
let hookRetorno: { data: unknown; isError: boolean } = { data: undefined, isError: false };

vi.mock("@tanstack/react-query", () => ({
  useQuery: (opcoes: Record<string, unknown>) => {
    opcoesQuery = opcoes;
    return hookRetorno;
  },
  useQueryClient: () => ({ invalidateQueries: vi.fn() }),
}));
vi.mock("@/contexts/auth-context", () => ({ useAuth: () => ({ user: { id: "u-1" } }) }));
vi.mock("@/contexts/demo-context", () => ({ useDemo: () => ({ isDemoMode: false }) }));
vi.mock("@/hooks/useOrganizations", () => ({ useActiveOrganization: () => ({ activeOrgId: "org-1" }) }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { channel: () => ({ on: () => ({ subscribe: () => ({}) }) }), removeChannel: vi.fn() } }));

vi.mock("@/integrations/supabase/withOrg", () => {
  const builder = {
    eq: (coluna: string, valor: unknown) => {
      ultimaConsulta!.filtros.push([coluna, valor]);
      return builder;
    },
    limit: (n: number) => {
      const limite = n;
      return {
        // limit(n) devolve no máximo n linhas e não devolve count.
        then: (resolve: (r: Resposta) => void) =>
          resolve({ data: respostas[0].data ? respostas[0].data.slice(0, limite) : null, error: respostas[0].error }),
      };
    },
    then: (resolve: (r: Resposta) => void) => {
      const r = respostas[0];
      // Cadeia com head:true devolve `count` (sem linhas).
      const head = !!(ultimaConsulta!.opcoes as { head?: boolean } | null)?.head;
      resolve(head ? { data: null, error: r.error, count: r.count } : r);
    },
  };
  return {
    db: {
      from: () => ({
        select: (colunas: string, opcoes?: unknown) => {
          ultimaConsulta = { colunas, opcoes, filtros: [] };
          return builder;
        },
      }),
    },
  };
});

import { renderHook } from "@testing-library/react";
import { useNotificationCount } from "../useNotificationCount";

const executarQuery = () => (opcoesQuery!.queryFn as () => Promise<number>)();

describe("useNotificationCount conta não lidas sem saturar no teto (E393)", () => {
  beforeEach(() => {
    ultimaConsulta = null;
    opcoesQuery = null;
    respostas.length = 0;
    hookRetorno = { data: undefined, isError: false };
  });

  it("com 193 não lidas o número exato chega ao sino (não trava em 100)", async () => {
    const ids = Array.from({ length: 193 }, (_, i) => ({ id: `n-${i}` }));
    respostas.push({ data: ids, error: null, count: ids.length });
    renderHook(() => useNotificationCount());
    await expect(executarQuery()).resolves.toBe(193);
    expect(ultimaConsulta).toMatchObject({ colunas: "id", opcoes: { count: "exact", head: true } });
    expect(ultimaConsulta!.filtros).toEqual([["read", false]]);
  });

  it("zero não lidas devolve 0", async () => {
    respostas.push({ data: [], error: null, count: 0 });
    renderHook(() => useNotificationCount());
    await expect(executarQuery()).resolves.toBe(0);
  });

  it("erro do banco propaga (não vira zero silencioso)", async () => {
    respostas.push({ data: null, error: { message: "falhou" } });
    renderHook(() => useNotificationCount());
    await expect(executarQuery()).rejects.toEqual({ message: "falhou" });
  });

  it("avisa quando a contagem falha (badge da barra móvel não mente zero)", () => {
    const avisos: boolean[] = [];
    hookRetorno = { data: undefined, isError: true };
    renderHook(() => useNotificationCount((indisponivel) => avisos.push(indisponivel)));
    expect(avisos).toEqual([true]);
  });

  it("mantém o polling de 30s e a espera pela organização ativa", () => {
    renderHook(() => useNotificationCount());
    expect(opcoesQuery).toMatchObject({ refetchInterval: 30_000, enabled: true });
    expect(opcoesQuery!.queryKey).toEqual(["notifications-count", false, "org-1"]);
  });
});
