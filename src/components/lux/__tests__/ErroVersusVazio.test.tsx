import type { ReactNode } from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

/**
 * A-096 — falha de rede não pode aparecer como "nada cadastrado".
 *
 * As três telas liam só `data` e `isLoading`: com a consulta falhando, a lista
 * vinha vazia e a tela afirmava que não há e-mail suprimido, negócio ou
 * automação rodando. Aqui cada uma é renderizada com a consulta em erro e tem
 * de mostrar o aviso de falha, não o estado vazio.
 */

const estado = vi.hoisted(() => ({
  supressoes: { isError: false, error: null as Error | null },
  etapas: { isError: false, error: null as Error | null },
  negocios: { isError: false, error: null as Error | null },
  automacoes: { isError: false, error: null as Error | null },
}));

const refetch = vi.hoisted(() => vi.fn());

vi.mock("@/hooks/useEmailSuppressions", () => ({
  useEmailSuppressions: () => ({
    data: [],
    isLoading: false,
    isError: estado.supressoes.isError,
    error: estado.supressoes.error,
    refetch,
    addSuppression: { mutate: vi.fn(), isPending: false },
    removeSuppression: { mutate: vi.fn(), isPending: false },
  }),
  SUPPRESSION_REASON_LABELS: {
    unsubscribe: "Descadastro",
    bounce: "Bounce",
    complaint: "Reclamação",
    manual: "Manual",
  },
}));

vi.mock("@/hooks/useTaskReminders", () => ({ useTaskReminders: () => {} }));
vi.mock("@/hooks/useDeals", () => ({
  useDealStages: () => ({
    data: [],
    isLoading: false,
    isError: estado.etapas.isError,
    error: estado.etapas.error,
    refetch,
  }),
  useDeals: () => ({
    data: [],
    isError: estado.negocios.isError,
    error: estado.negocios.error,
    refetch,
    updateDeal: { mutate: vi.fn() },
  }),
}));
vi.mock("@/hooks/useDealPredictions", () => ({
  useDealPredictions: () => ({ byDealId: new Map(), totalWeighted: 0 }),
}));
vi.mock("@/hooks/useLeadScores", () => ({ useLeadScores: () => ({ refresh: vi.fn() }) }));
vi.mock("@/components/lux/permissions/PermissionGate", () => ({
  PermissionGate: ({ children }: { children: ReactNode }) => <>{children}</>,
}));
vi.mock("@/components/lux/deals/DealDetailDrawer", () => ({ DealDetailDrawer: () => null }));
vi.mock("@/components/lux/deals/AddDealDialog", () => ({ AddDealDialog: () => null }));
vi.mock("@/components/lux/deals/StagesManagerDialog", () => ({ StagesManagerDialog: () => null }));
vi.mock("@/components/lux/deals/LostReasonsDialog", () => ({ LostReasonsDialog: () => null }));
vi.mock("@/components/lux/deals/AcoesDoDiaPanel", () => ({ AcoesDoDiaPanel: () => null }));

vi.mock("@/hooks/useAutomationsMonitor", () => ({
  useAutomationsMonitor: () => ({
    companies: [],
    queue: [],
    events: [],
    deadLetter: [],
    kpis: {
      total: 0,
      scraped: 0,
      enriched: 0,
      located: 0,
      queued: 0,
      processing: 0,
      errors: 0,
    },
    isLoading: false,
    isError: estado.automacoes.isError,
    error: estado.automacoes.error,
    refetchAll: refetch,
  }),
}));

vi.mock("framer-motion", async () => {
  const { mockFramerMotion } = await import("@/test/mockFramerMotion");
  return mockFramerMotion();
});

const { EmailSuppressionsView } = await import("../EmailSuppressionsView");
const { DealsView } = await import("../DealsView");
const { AutomationsRealtimeView } = await import("../automations/AutomationsRealtimeView");

const envolver = () => {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={qc}>{children}</QueryClientProvider>
  );
};

beforeEach(() => {
  refetch.mockReset();
  estado.supressoes = { isError: false, error: null };
  estado.etapas = { isError: false, error: null };
  estado.negocios = { isError: false, error: null };
  estado.automacoes = { isError: false, error: null };
});

describe("erro de rede nunca vira estado vazio (A-096)", () => {
  it("supressão de e-mail: erro aparece como falha, não como lista vazia", () => {
    estado.supressoes = { isError: true, error: new Error("Falha na conexão") };
    render(<EmailSuppressionsView />, { wrapper: envolver() });

    expect(screen.getByText("Erro ao carregar")).toBeInTheDocument();
    expect(screen.getByText("Falha na conexão")).toBeInTheDocument();
    expect(screen.queryByText("Lista vazia")).not.toBeInTheDocument();
  });

  it("supressão de e-mail: sem erro continua mostrando lista vazia", () => {
    render(<EmailSuppressionsView />, { wrapper: envolver() });

    expect(screen.getByText("Lista vazia")).toBeInTheDocument();
    expect(screen.queryByText("Erro ao carregar")).not.toBeInTheDocument();
  });

  it("pipeline: erro nas etapas não vira 'Configurando estágios padrão'", () => {
    estado.etapas = { isError: true, error: new Error("etapas fora do ar") };
    render(<DealsView />, { wrapper: envolver() });

    expect(screen.getByText("Erro ao carregar")).toBeInTheDocument();
    expect(screen.getByText("etapas fora do ar")).toBeInTheDocument();
    expect(screen.queryByText(/Configurando estágios padrão/)).not.toBeInTheDocument();
  });

  it("pipeline: erro só nos negócios também aparece", () => {
    estado.negocios = { isError: true, error: new Error("negócios fora do ar") };
    render(<DealsView />, { wrapper: envolver() });

    expect(screen.getByText("negócios fora do ar")).toBeInTheDocument();
  });

  it("automações: erro esconde os KPIs zerados", () => {
    estado.automacoes = { isError: true, error: new Error("fila inacessível") };
    render(<AutomationsRealtimeView />, { wrapper: envolver() });

    expect(screen.getByText("fila inacessível")).toBeInTheDocument();
    expect(screen.queryByText("Por Empresa")).not.toBeInTheDocument();
  });

  it("automações: sem erro as abas continuam na tela", () => {
    render(<AutomationsRealtimeView />, { wrapper: envolver() });

    expect(screen.getByText("Por Empresa")).toBeInTheDocument();
    expect(screen.queryByText("Erro ao carregar")).not.toBeInTheDocument();
  });
});
