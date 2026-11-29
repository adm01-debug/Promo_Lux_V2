import { describe, it, expect, vi, beforeEach } from "vitest";
import { render } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ConfirmProvider } from "@/hooks/useConfirm";
import type { SupabaseCall } from "@/test/mockSupabaseClient";

const chamadas = vi.hoisted(() => [] as SupabaseCall[]);

vi.mock("@/integrations/supabase/withOrg", async () => {
  const { createSupabaseClientMock } =
    await import("@/test/mockSupabaseClient");
  const cliente = createSupabaseClientMock({
    result: () => ({ data: [], error: null }),
    calls: chamadas,
  });
  return {
    db: cliente,
    ensureSameOrg: () => null,
    getActiveOrgId: () => "org-teste-lista",
  };
});

vi.mock("framer-motion", async () => {
  const { mockFramerMotion } = await import("@/test/mockFramerMotion");
  return mockFramerMotion();
});

vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }));
vi.mock("@/contexts/active-org-context", () => ({
  useActiveOrganization: () => ({
    activeOrgId: "org-teste-lista",
    activeOrganization: null,
    isResolvingOrg: false,
    user: { id: "usuario-teste" },
    memberships: [],
    switchOrg: vi.fn(),
    refresh: vi.fn(),
  }),
}));

import { CompaniesView } from "../CompaniesView";

describe("CompaniesView — volume da consulta da lista", () => {
  beforeEach(() => {
    chamadas.length = 0;
  });

  it("pede so as colunas que a tabela usa, sem o bloco de dados brutos", async () => {
    const qc = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    render(
      <QueryClientProvider client={qc}>
        <TooltipProvider>
          <ConfirmProvider>
            <CompaniesView />
          </ConfirmProvider>
        </TooltipProvider>
      </QueryClientProvider>,
    );

    await vi.waitFor(() => {
      expect(
        chamadas.some((c) => c.table === "companies" && c.method === "select"),
      ).toBe(true);
    });

    const colunas = String(
      chamadas.find((c) => c.table === "companies" && c.method === "select")
        ?.args[0],
    );
    expect(colunas).not.toBe("*");
    expect(colunas).not.toContain("raw_data");
    for (const obrigatoria of [
      "id",
      "name",
      "ipc_score",
      "version",
      "organization_id",
    ]) {
      expect(colunas).toContain(obrigatoria);
    }
  });
});
