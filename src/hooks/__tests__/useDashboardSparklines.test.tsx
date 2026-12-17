import type { ReactNode } from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

const rpc = vi.hoisted(() => vi.fn());
const estado = vi.hoisted(() => ({ orgId: "org-1" as string | null, demo: false }));

vi.mock("@/integrations/supabase/client", () => ({ supabase: { rpc } }));
vi.mock("@/contexts/active-org-context", () => ({
  useActiveOrganization: () => ({ activeOrgId: estado.orgId }),
}));
vi.mock("@/contexts/demo-context", () => ({
  useDemo: () => ({ isDemoMode: estado.demo }),
}));

const { useDashboardSparklines, DIAS_DA_SERIE } = await import("../useDashboardSparklines");

const envolver = () => {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={qc}>{children}</QueryClientProvider>
  );
};

beforeEach(() => {
  rpc.mockReset();
  estado.orgId = "org-1";
  estado.demo = false;
});

describe("useDashboardSparklines (A-088)", () => {
  it("le a serie real do banco, com a organizacao ativa", async () => {
    rpc.mockResolvedValue({
      data: {
        dias: ["2026-12-15", "2026-12-16", "2026-12-17"],
        companies: [10, 12, 12],
        integrations: [1, 1, 2],
      },
      error: null,
    });

    const { result } = renderHook(() => useDashboardSparklines(), { wrapper: envolver() });

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(rpc).toHaveBeenCalledWith("dashboard_sparklines", {
      p_org_id: "org-1",
      p_dias: DIAS_DA_SERIE,
    });
    expect(result.current.series?.companies).toEqual([10, 12, 12]);
    expect(result.current.series?.integrations).toEqual([1, 1, 2]);
  });

  it("serie ausente vira null, nunca numero inventado", async () => {
    rpc.mockResolvedValue({ data: {}, error: null });

    const { result } = renderHook(() => useDashboardSparklines(), { wrapper: envolver() });

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.series?.companies).toEqual([]);
  });

  it("erro do banco nao vira serie", async () => {
    rpc.mockResolvedValue({ data: null, error: { message: "sem acesso a esta organizacao" } });

    const { result } = renderHook(() => useDashboardSparklines(), { wrapper: envolver() });

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.series).toBeNull();
  });

  it("nao consulta sem organizacao ativa nem em demonstracao", async () => {
    estado.orgId = null;
    renderHook(() => useDashboardSparklines(), { wrapper: envolver() });
    estado.orgId = "org-1";
    estado.demo = true;
    renderHook(() => useDashboardSparklines(), { wrapper: envolver() });
    await waitFor(() => expect(rpc).not.toHaveBeenCalled());
  });
});
