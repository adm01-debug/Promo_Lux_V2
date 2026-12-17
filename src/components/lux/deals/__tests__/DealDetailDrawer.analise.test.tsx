import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { DealDetailDrawer } from "../DealDetailDrawer";

// A análise de conversa é gravada com o tipo da interação de origem
// (`call`/`note`/...), porque o banco não aceita `conversation_intel`;
// quem identifica a análise é `metadata.kind`.
const estado = vi.hoisted(() => ({
  atividades: [] as Array<Record<string, unknown>>,
}));

vi.mock("@/hooks/useDeals", () => ({
  useDeals: () => ({
    updateDeal: { mutate: vi.fn() },
    deleteDeal: { mutate: vi.fn() },
  }),
  useDealActivities: () => ({
    data: estado.atividades,
    addActivity: { mutateAsync: vi.fn(), isPending: false },
  }),
  useDealStages: () => ({ data: [] }),
}));
vi.mock("@/hooks/useLostReasons", () => ({
  useLostReasons: () => ({ reasons: [] }),
}));
vi.mock("@/hooks/confirm-context", () => ({
  useConfirm: () => vi.fn().mockResolvedValue(false),
}));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: { functions: { invoke: vi.fn() } },
}));
vi.mock("../DealTasksPanel", () => ({ DealTasksPanel: () => null }));

const negocio = {
  id: "deal-1",
  title: "Negócio Alfa",
  value: 1000,
  currency: "BRL",
  stage_id: null,
  version: 1,
} as unknown as Parameters<typeof DealDetailDrawer>[0]["deal"];

const abrir = () => {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <DealDetailDrawer deal={negocio} open onOpenChange={() => {}} />
    </QueryClientProvider>,
  );
};

describe("análise de conversa no histórico do negócio", () => {
  it("mostra título, conteúdo e selos da análise gravada como ligação", () => {
    estado.atividades = [
      {
        id: "act-1",
        deal_id: "deal-1",
        type: "call",
        title: "Análise de ligação gravada por IA",
        content: "Vendedor: bom dia",
        metadata: {
          kind: "conversation_intel",
          analysis: { sentiment: "positive", urgency: "alta" },
        },
        created_at: "2026-12-17T10:00:00.000Z",
      },
    ];
    abrir();
    expect(
      screen.getByText("Análise de ligação gravada por IA"),
    ).toBeInTheDocument();
    expect(screen.getByText("Vendedor: bom dia")).toBeInTheDocument();
    expect(screen.getByText("positive")).toBeInTheDocument();
    expect(screen.getByText("alta")).toBeInTheDocument();
  });

  it("nota comum sem análise não ganha selo de sentimento", () => {
    estado.atividades = [
      {
        id: "act-2",
        deal_id: "deal-1",
        type: "note",
        title: "Liguei para o cliente",
        content: null,
        metadata: {},
        created_at: "2026-12-17T10:00:00.000Z",
      },
    ];
    abrir();
    expect(screen.getByText("Liguei para o cliente")).toBeInTheDocument();
    expect(screen.queryByText("positive")).not.toBeInTheDocument();
  });
});
