import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

const resumoMock = vi.hoisted(() => ({ current: [] as unknown[] }));

vi.mock("@/lib/api/enrichmentCost", async () => {
  const real = await vi.importActual<typeof import("@/lib/api/enrichmentCost")>(
    "@/lib/api/enrichmentCost",
  );
  return {
    ...real,
    buscarResumoDeCusto: vi.fn(async () => resumoMock.current),
    buscarPrecosDeProvider: vi.fn(async () => []),
    salvarPrecoDeProvider: vi.fn(async () => undefined),
  };
});

vi.mock("@/contexts/active-org-context", () => ({
  useActiveOrganization: () => ({ activeOrgId: "org-1" }),
}));

vi.mock("@/hooks/usePermissions", () => ({
  usePermissions: () => ({ isAdmin: false }),
}));

import { EnrichmentCostPanel } from "../EnrichmentCostPanel";

const renderPanel = () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <EnrichmentCostPanel />
    </QueryClientProvider>,
  );
};

describe("EnrichmentCostPanel", () => {
  it("mostra o estado vazio quando nao houve tentativa no periodo", async () => {
    resumoMock.current = [];
    renderPanel();
    expect(
      await screen.findByText(/Nenhuma tentativa de enriquecimento registrada/i),
    ).toBeInTheDocument();
  });

  it("lista provider, acertos e custo, e avisa quando falta preco cadastrado", async () => {
    resumoMock.current = [
      {
        provider: "leadcontact",
        capability: "email",
        runs: 4,
        hits: 3,
        misses: 1,
        errors: 0,
        hit_rate: 0.75,
        cost_estimated: 0.4,
        cost_actual: 0,
        avg_latency_ms: 820,
        last_run_at: "2026-12-13T12:00:00Z",
      },
    ];
    renderPanel();
    expect(await screen.findByText("LeadContact")).toBeInTheDocument();
    expect(screen.getByText(/4 tentativas · 75% de acerto/)).toBeInTheDocument();
    expect(screen.getByText(/0,13 por acerto/)).toBeInTheDocument();
    expect(screen.getByText(/Sem preço cadastrado para: LeadContact/i)).toBeInTheDocument();
  });
});