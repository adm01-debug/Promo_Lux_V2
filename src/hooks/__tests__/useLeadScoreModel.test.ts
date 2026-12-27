import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { createElement } from "react";

const h = vi.hoisted(() => ({
  rpc: vi.fn(),
  orgId: "org-1" as string | null,
}));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: { rpc: (...args: unknown[]) => h.rpc(...args) },
}));

vi.mock("@/contexts/active-org-context", () => ({
  useActiveOrganization: () => ({ activeOrgId: h.orgId, activeOrg: null, setActive: () => {} }),
}));

const toastSuccess = vi.hoisted(() => vi.fn());
const toastError = vi.hoisted(() => vi.fn());
vi.mock("@/lib/aviso", () => ({ toast: { success: toastSuccess, error: toastError } }));

import { useLeadScoreModel, useTrainLeadScoreModel, useRefreshOrgScores } from "../useLeadScoreModel";

function wrapper({ children }: { children: ReactNode }) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return createElement(QueryClientProvider, { client: qc }, children);
}

const modelo = {
  id: "m1",
  organization_id: "org-1",
  versao: "v20261213120000",
  treinado_em: "2026-12-13T12:00:00Z",
  amostra_n: 12,
  positivos: 6,
  negativos: 6,
  acuracia: 1,
  pesos: { cargo_decisor: 1 },
  escala: { min: -0.9, max: 4.5 },
  limiar: 50,
  ativo: true,
};

describe("useLeadScoreModel", () => {
  beforeEach(() => {
    h.rpc.mockReset();
    h.orgId = "org-1";
    toastSuccess.mockClear();
    toastError.mockClear();
  });

  it("busca o modelo ativo pela RPC escopada na organizacao", async () => {
    h.rpc.mockResolvedValue({ data: modelo, error: null });
    const { result } = renderHook(() => useLeadScoreModel(), { wrapper });

    await waitFor(() => expect(result.current.data).toEqual(modelo));
    expect(h.rpc).toHaveBeenCalledWith("lead_score_modelo_ativo", { _org_id: "org-1" });
  });

  it("retorna null quando a organizacao ainda nao treinou nenhum modelo", async () => {
    h.rpc.mockResolvedValue({ data: null, error: null });
    const { result } = renderHook(() => useLeadScoreModel(), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toBeNull();
  });

  it("descarta a linha em branco que a RPC devolve sem modelo ativo", async () => {
    // A RPC retorna um composite: sem modelo ela traz a linha toda nula, nao null.
    // Medido em 2026-12-17: select to_jsonb(lead_score_modelo_ativo(...)) ->
    // {"id": null, "ativo": null, "pesos": null, ...}
    h.rpc.mockResolvedValue({
      data: {
        id: null,
        organization_id: null,
        versao: null,
        treinado_em: null,
        amostra_n: null,
        positivos: null,
        negativos: null,
        acuracia: null,
        pesos: null,
        escala: null,
        limiar: null,
        ativo: null,
      },
      error: null,
    });
    const { result } = renderHook(() => useLeadScoreModel(), { wrapper });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toBeNull();
  });

  it("nao consulta sem organizacao ativa", () => {
    h.orgId = null;
    const { result } = renderHook(() => useLeadScoreModel(), { wrapper });

    expect(result.current.fetchStatus).toBe("idle");
    expect(h.rpc).not.toHaveBeenCalled();
  });

  it("treina usando o retorno escalar da RPC e avisa a acuracia", async () => {
    h.rpc.mockResolvedValue({ data: modelo, error: null });
    const { result } = renderHook(() => useTrainLeadScoreModel(), { wrapper });

    const out = await result.current.mutateAsync();
    expect(h.rpc).toHaveBeenCalledWith("treinar_lead_score_modelo", { _org_id: "org-1" });
    expect(out).toEqual(modelo);
    await waitFor(() =>
      expect(toastSuccess).toHaveBeenCalledWith("Modelo v20261213120000 treinado: acuracia 100%"),
    );
  });

  it("desembrulha o retorno em linha unica de refresh_org_scores", async () => {
    h.rpc.mockResolvedValue({
      data: [{ leads_atualizados: 7, deals_atualizados: 3 }],
      error: null,
    });
    const { result } = renderHook(() => useRefreshOrgScores(), { wrapper });

    const out = await result.current.mutateAsync();
    expect(out).toEqual({ leads_atualizados: 7, deals_atualizados: 3 });
    await waitFor(() =>
      expect(toastSuccess).toHaveBeenCalledWith("7 contatos e 3 deals recalculados"),
    );
  });

  it("mostra erro quando a RPC falha", async () => {
    h.rpc.mockResolvedValue({ data: null, error: { message: "Amostra insuficiente para treinar" } });
    const { result } = renderHook(() => useTrainLeadScoreModel(), { wrapper });

    await expect(result.current.mutateAsync()).rejects.toBeTruthy();
    await waitFor(() =>
      expect(toastError).toHaveBeenCalledWith("Falha ao treinar: Amostra insuficiente para treinar"),
    );
  });
});
