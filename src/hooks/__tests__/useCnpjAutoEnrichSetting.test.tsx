import type { ReactNode } from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor, act } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

const rpc = vi.hoisted(() => vi.fn());

vi.mock("@/integrations/supabase/client", () => ({ supabase: { rpc } }));
vi.mock("@/contexts/active-org-context", () => ({
  useActiveOrganization: () => ({ activeOrgId: "org-1" }),
}));

const { useCnpjAutoEnrichSetting } =
  await import("../useCnpjAutoEnrichSetting");

const envolver = () => {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={qc}>{children}</QueryClientProvider>
  );
};

beforeEach(() => rpc.mockReset());

describe("useCnpjAutoEnrichSetting (A-114)", () => {
  it("le a chave da organizacao, nao o localStorage", async () => {
    window.localStorage.setItem("lux:cnpj-auto-enrich", "1");
    rpc.mockResolvedValue({
      data: { enabled: false, can_manage: true },
      error: null,
    });

    const { result } = renderHook(() => useCnpjAutoEnrichSetting(), {
      wrapper: envolver(),
    });

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(rpc).toHaveBeenCalledWith("org_cnpj_auto_enrich", {
      p_org_id: "org-1",
    });
    expect(result.current.enabled).toBe(false);
    expect(result.current.canManage).toBe(true);
    window.localStorage.removeItem("lux:cnpj-auto-enrich");
  });

  it("nao gasta credito enquanto a resposta nao chega", async () => {
    let liberar: (v: unknown) => void = () => {};
    rpc.mockReturnValue(
      new Promise((resolve) => {
        liberar = resolve;
      }),
    );

    const { result } = renderHook(() => useCnpjAutoEnrichSetting(), {
      wrapper: envolver(),
    });
    expect(result.current.enabled).toBe(false);

    liberar({ data: { enabled: true, can_manage: true }, error: null });
    await waitFor(() => expect(result.current.enabled).toBe(true));
  });

  it("grava pela funcao da organizacao", async () => {
    rpc.mockResolvedValue({
      data: { enabled: true, can_manage: true },
      error: null,
    });
    const { result } = renderHook(() => useCnpjAutoEnrichSetting(), {
      wrapper: envolver(),
    });
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    await act(async () => {
      await result.current.setEnabled(false);
    });

    expect(rpc).toHaveBeenCalledWith("set_org_cnpj_auto_enrich", {
      p_org_id: "org-1",
      p_enabled: false,
    });
  });

  it("propaga a recusa do banco quando quem clica nao e administrador", async () => {
    rpc.mockImplementation((nome: string) =>
      nome === "org_cnpj_auto_enrich"
        ? Promise.resolve({
            data: { enabled: true, can_manage: false },
            error: null,
          })
        : Promise.resolve({
            data: null,
            error: { message: "somente administrador da organizacao" },
          }),
    );
    const { result } = renderHook(() => useCnpjAutoEnrichSetting(), {
      wrapper: envolver(),
    });
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.canManage).toBe(false);

    await expect(
      act(async () => {
        await result.current.setEnabled(false);
      }),
    ).rejects.toThrow(/somente administrador/);
  });
});
