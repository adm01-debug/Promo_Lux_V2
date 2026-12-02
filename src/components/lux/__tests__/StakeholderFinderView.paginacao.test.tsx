import { describe, it, expect, vi, beforeEach } from "vitest";
import { render } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { SupabaseCall } from "@/test/mockSupabaseClient";

const chamadas = vi.hoisted(() => [] as SupabaseCall[]);

vi.mock("@/integrations/supabase/withOrg", async () => {
  const { createSupabaseClientMock } = await import("@/test/mockSupabaseClient");
  const cliente = createSupabaseClientMock({
    result: () => ({ data: [], error: null, count: 0 }),
    calls: chamadas,
  });
  return { db: cliente, ensureSameOrg: () => null, getActiveOrgId: () => "org-teste" };
});

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: () => ({ select: () => ({ order: () => ({ limit: () => Promise.resolve({ data: [], error: null }) }) }) }),
    functions: { invoke: vi.fn() },
    channel: () => ({ on: () => ({ subscribe: () => ({}) }) }),
    removeChannel: vi.fn(),
  },
}));

vi.mock("@/hooks/useLeadScores", () => ({
  useLeadScores: () => ({ byId: new Map(), refresh: vi.fn() }),
}));

vi.mock("framer-motion", async () => {
  const { mockFramerMotion } = await import("@/test/mockFramerMotion");
  return mockFramerMotion();
});

vi.mock("@/contexts/active-org-context", () => ({
  useActiveOrganization: () => ({
    activeOrgId: "org-teste",
    activeOrganization: null,
    isResolvingOrg: false,
    user: { id: "usuario-teste" },
    memberships: [],
    switchOrg: vi.fn(),
    refresh: vi.fn(),
  }),
}));

import { StakeholderFinderView } from "../StakeholderFinderView";

describe("StakeholderFinderView — paginacao no servidor", () => {
  beforeEach(() => {
    chamadas.length = 0;
  });

  it("pede uma faixa de linhas, contagem exata e nenhuma coluna de dados brutos", async () => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={qc}>
        <TooltipProvider>
          <StakeholderFinderView />
        </TooltipProvider>
      </QueryClientProvider>,
    );

    await vi.waitFor(() => {
      expect(
        chamadas.some((c) => c.table === "stakeholders" && c.method === "range"),
      ).toBe(true);
    });

    const selects = chamadas
      .filter((c) => c.table === "stakeholders" && c.method === "select")
      .map((c) => c.args);
    expect(selects.length).toBeGreaterThan(0);
    for (const args of selects) {
      expect(String(args[0])).not.toBe("*");
      expect(String(args[0])).not.toContain("raw_data");
    }
    expect(
      selects.some((a) => (a[1] as { count?: string } | undefined)?.count === "exact"),
    ).toBe(true);

    const faixas = chamadas
      .filter((c) => c.table === "stakeholders" && c.method === "range")
      .map((c) => c.args);
    expect(faixas).toContainEqual([0, 23]);
  });
});
