import { describe, it, expect, vi } from "vitest";
import { renderHook } from "@testing-library/react";

/**
 * Modo demonstracao dos negocios (I2/I5): sem organizacao gravada a tela de
 * Negocios, o historico do drawer e o painel do modelo precisam responder com
 * dados de exemplo — antes abriam vazios ou em erro de org ausente.
 */

const state = vi.hoisted(() => ({
  isDemoMode: false,
  inserted: [] as unknown[],
  rpc: vi.fn(),
  setQueryData: vi.fn(),
}));

vi.mock("@tanstack/react-query", () => ({
  useQuery: (opcoes: { queryKey: unknown[]; enabled?: boolean; queryFn: () => Promise<unknown> }) => ({
    data: undefined,
    isLoading: false,
    isPending: false,
    error: null,
    // Expõe a configuracao para o teste inspecionar o caminho da demonstracao.
    _opcoes: opcoes,
  }),
  useQueryClient: () => ({
    invalidateQueries: vi.fn(),
    cancelQueries: vi.fn(),
    setQueryData: state.setQueryData,
    getQueryData: vi.fn(),
  }),
  useMutation: (opcoes: { mutationFn: () => Promise<unknown>; onSuccess?: () => void }) => opcoes,
}));

vi.mock("@/contexts/demo-context", () => ({ useDemo: () => ({ isDemoMode: state.isDemoMode }) }));
vi.mock("@/contexts/auth-context", () => ({ useAuth: () => ({ user: null }) }));
vi.mock("@/contexts/active-org-context", () => ({
  useActiveOrganization: () => ({ activeOrgId: null }),
}));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { rpc: state.rpc } }));
vi.mock("@/integrations/supabase/withOrg", () => ({
  db: {
    from: () => ({
      insert: (linha: unknown) => {
        state.inserted.push(linha);
        return Promise.resolve({ error: null });
      },
    }),
  },
}));
vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));
vi.mock("@/lib/api/workflows", () => ({ workflowApi: { emitirEvento: vi.fn() } }));

import { useDealActivities } from "@/hooks/useDeals";
import { useLeadScoreModel, useRefreshOrgScores, useTrainLeadScoreModel } from "@/hooks/useLeadScoreModel";
import { DEMO_DEAL_ACTIVITIES, DEMO_LEAD_SCORE_MODEL } from "@/lib/demoDealModelo";

type Opcoes = { queryKey: unknown[]; enabled?: boolean; queryFn: () => Promise<unknown> };

describe("negocios no modo demonstracao", () => {
  it("lista o historico de exemplo sem exigir sessao", async () => {
    state.isDemoMode = true;
    const { result } = renderHook(() => useDealActivities("d-01"));
    const opcoes = (result.current as unknown as { _opcoes: Opcoes })._opcoes;

    expect(opcoes.enabled).toBe(true);
    await expect(opcoes.queryFn()).resolves.toEqual(DEMO_DEAL_ACTIVITIES["d-01"]);
  });

  it("negocio sem historico de exemplo devolve lista vazia, nao undefined", async () => {
    state.isDemoMode = true;
    const { result } = renderHook(() => useDealActivities("d-99"));
    const opcoes = (result.current as unknown as { _opcoes: Opcoes })._opcoes;
    await expect(opcoes.queryFn()).resolves.toEqual([]);
  });

  it("adicionar atividade na demonstracao nao grava no banco e aparece na sessao", async () => {
    state.isDemoMode = true;
    state.inserted.length = 0;
    state.setQueryData.mockClear();

    const { result } = renderHook(() => useDealActivities("d-04"));
    const mutationFn = (result.current.addActivity as unknown as {
      mutationFn: (i: { type: string; title: string; content?: string }) => Promise<void>;
    }).mutationFn;

    await mutationFn({ type: "note", title: "Follow-up telefonico", content: "Pediu proposta nova" });

    expect(state.inserted).toHaveLength(0);
    expect(state.setQueryData).toHaveBeenCalledTimes(1);
  });

  it("o painel do modelo mostra o modelo de exemplo sem organizacao ativa", async () => {
    state.isDemoMode = true;
    state.rpc.mockClear();

    const { result } = renderHook(() => useLeadScoreModel());
    const opcoes = (result.current as unknown as { _opcoes: Opcoes })._opcoes;

    expect(opcoes.enabled).toBe(true);
    await expect(opcoes.queryFn()).resolves.toEqual(DEMO_LEAD_SCORE_MODEL);
    expect(state.rpc).not.toHaveBeenCalled();
  });

  it("treinar e recalcular na demonstracao respondem sem chamar o banco", async () => {
    state.isDemoMode = true;
    state.rpc.mockClear();

    const treino = renderHook(() => useTrainLeadScoreModel());
    const recalc = renderHook(() => useRefreshOrgScores());

    const treinar = (treino.result.current as unknown as { mutationFn: () => Promise<unknown> }).mutationFn;
    const recalcular = (recalc.result.current as unknown as { mutationFn: () => Promise<unknown> }).mutationFn;

    await expect(treinar()).resolves.toEqual(DEMO_LEAD_SCORE_MODEL);
    await expect(recalcular()).resolves.toEqual({ leads_atualizados: 8, deals_atualizados: 10 });
    expect(state.rpc).not.toHaveBeenCalled();
  });
});
