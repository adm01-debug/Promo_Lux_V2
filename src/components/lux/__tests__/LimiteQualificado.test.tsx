// E167 (Q04-J4): mapa, tabela e relatório semanal decidem "qualificado" pela
// fonte única. Aqui a fonte é trocada por um limite diferente (90): quem tiver
// um número solto continua respondendo como se fosse 60 e o teste reprova.
import { describe, expect, it, vi } from "vitest";
import { render, renderHook, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";

const linhas = vi.hoisted(() => ({ atual: [] as unknown[] }));

vi.mock("@/components/lux/company-filters-utils", async (original) => ({
  ...(await original<
    typeof import("@/components/lux/company-filters-utils")
  >()),
  isQualifiedScore: (s: number | null | undefined) => (s ?? 0) >= 90,
}));
vi.mock("@/integrations/supabase/client", async () => {
  const { createSupabaseClientMock } =
    await import("@/test/mockSupabaseClient");
  return {
    supabase: createSupabaseClientMock({
      result: () => ({ data: linhas.atual, error: null }),
    }),
  };
});
vi.mock("@/contexts/demo-context", () => ({
  useDemo: () => ({ isDemoMode: false }),
}));
vi.mock("@/contexts/active-org-context", () => ({
  useActiveOrganization: () => ({
    activeOrgId: "org-1",
    activeOrg: null,
    setActive: vi.fn(),
  }),
}));

import {
  getMarkerIcon,
  greenIcon,
  goldIcon,
  type CompanyWithCoords,
} from "@/components/lux/map/MapMarkerIcons";
import { popupDaEmpresa } from "@/components/lux/map/popupEmpresa";
import { CompanyAutomationTable } from "@/components/lux/automations/CompanyAutomationTable";
import { useWeeklyPerformance } from "@/hooks/useWeeklyPerformance";
import { setActiveOrgId } from "@/integrations/supabase/withOrg";

const empresa = (ipc_score: number) => ({
  id: `e${ipc_score}`,
  name: `Nota ${ipc_score}`,
  ipc_score,
});

describe("limite de lead qualificado: fonte única", () => {
  it("a fonte vale 60, o mesmo número conferido no banco por scripts/sql/check-perfil-ideal.sql", async () => {
    const real = await vi.importActual<
      typeof import("@/components/lux/company-filters-utils")
    >("@/components/lux/company-filters-utils");
    expect(real.QUALIFIED_SCORE_THRESHOLD).toBe(60);
    expect([59, 60, null].map(real.isQualifiedScore)).toEqual([
      false,
      true,
      false,
    ]);
  });

  it("o marcador e o balão do mapa seguem a fonte", () => {
    expect(getMarkerIcon(75)).toBe(goldIcon);
    expect(getMarkerIcon(90)).toBe(greenIcon);
    // Cor da nota no balão: 75 tem de sair igual a uma nota baixa, e 90 não.
    const corDaNota = (nota: number) =>
      /font-weight:700;color:([^"]+)">/.exec(
        popupDaEmpresa(empresa(nota) as CompanyWithCoords),
      )?.[1];
    expect(corDaNota(75)).toBe(corDaNota(10));
    expect(corDaNota(90)).toBeDefined();
    expect(corDaNota(90)).not.toBe(corDaNota(75));
  });

  it("a tabela de automações segue a fonte", () => {
    render(
      <CompanyAutomationTable
        companies={
          [empresa(75), empresa(90)].map((e) => ({
            ...e,
            source: "gmaps",
            enriched: true,
            lat: null,
            lng: null,
            updated_at: new Date().toISOString(),
          })) as Parameters<typeof CompanyAutomationTable>[0]["companies"]
        }
      />,
    );
    expect(screen.getByText("75", { selector: "div" })).not.toHaveClass(
      "bg-primary",
    );
    expect(screen.getByText("90", { selector: "div" })).toHaveClass(
      "bg-primary",
    );
  });

  it("o relatório semanal segue a fonte", async () => {
    setActiveOrgId("org-1");
    const agora = new Date().toISOString();
    linhas.atual = [75, 90].map((ipc_score) => ({
      created_at: agora,
      ipc_score,
    }));
    const qc = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    const { result } = renderHook(() => useWeeklyPerformance(), {
      wrapper: ({ children }: { children: ReactNode }) => (
        <QueryClientProvider client={qc}>{children}</QueryClientProvider>
      ),
    });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data?.at(-1)).toMatchObject({
      raspadas: 2,
      qualificadas: 1,
    });
  });
});
