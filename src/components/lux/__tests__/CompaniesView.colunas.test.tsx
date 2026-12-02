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

    // A tela faz duas consultas em `companies`: a pagina da lista e a amostra
    // curta que alimenta as contagens do painel de filtros. Nenhuma das duas
    // pode pedir `*` nem o bloco de dados brutos.
    const selects = chamadas
      .filter((c) => c.table === "companies" && c.method === "select")
      .map((c) => String(c.args[0]));
    expect(selects.length).toBeGreaterThan(0);
    for (const colunas of selects) {
      expect(colunas).not.toBe("*");
      expect(colunas).not.toContain("raw_data");
    }

    const colunasDaLista = selects.find((c) => c.includes("name")) ?? "";
    for (const obrigatoria of [
      "id",
      "name",
      "ipc_score",
      "version",
      "organization_id",
    ]) {
      expect(colunasDaLista).toContain(obrigatoria);
    }
  });

  it("pagina no servidor: pede contagem exata e uma faixa de linhas", async () => {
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
        chamadas.some((c) => c.table === "companies" && c.method === "range"),
      ).toBe(true);
    });

    // Contagem total vinda do servidor, nao do tamanho do array recebido.
    const comContagem = chamadas.filter(
      (c) =>
        c.table === "companies" &&
        c.method === "select" &&
        (c.args[1] as { count?: string } | undefined)?.count === "exact",
    );
    expect(comContagem.length).toBeGreaterThan(0);

    // A pagina da lista pede exatamente 20 linhas (0..19).
    const faixas = chamadas
      .filter((c) => c.table === "companies" && c.method === "range")
      .map((c) => c.args);
    expect(faixas).toContainEqual([0, 19]);
  });
});
