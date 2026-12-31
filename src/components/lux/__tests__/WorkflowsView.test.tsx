import { describe, it, expect, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ConfirmarRecusando } from "@/test/confirmarAceitando";

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: vi.fn(() => ({
      select: vi.fn(() => ({
        order: vi.fn(() => ({
          then: vi.fn(),
          data: [],
          error: null,
        })),
        eq: vi.fn(() => ({ data: [], error: null })),
        data: [],
        error: null,
      })),
    })),
  },
}));

vi.mock("@/lib/api/workflows", () => ({
  workflowApi: {
    list: vi.fn().mockResolvedValue([
      {
        id: "w1",
        name: "Test Workflow",
        description: "Desc",
        status: "active",
        steps: [{ id: "s1", type: "source", label: "Source", config: {} }],
        config: {},
        leads_processed: 100,
        leads_qualified: 50,
        success_rate: 80,
        last_run_at: "2026-04-01T10:00:00Z",
        created_at: "2026-03-01T10:00:00Z",
        updated_at: "2026-04-01T10:00:00Z",
        user_id: "u1",
      },
    ]),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
    execute: vi.fn(),
    updateSchedule: vi.fn(),
  },
}));

vi.mock("@/hooks/usePermissions", () => ({
  useCan: () => true,
  usePermissions: () => ({ role: "admin", isAdmin: true, can: () => true }),
}));

vi.mock("@/contexts/active-org-context", () => ({
  useActiveOrganization: () => ({
    activeOrgId: "org-test",
    activeOrg: { id: "org-test", name: "Org Teste" },
    setActive: vi.fn(),
  }),
}));

vi.mock("@/contexts/auth-context", () => ({ useAuth: () => ({ user: { id: "u1" } }) }));

const conta = vi.hoisted(() => ({ tem: undefined as boolean | undefined }));
vi.mock("@/hooks/useContaDeEnvio", () => ({ useContaDeEnvio: () => ({ data: conta.tem }) }));

vi.mock("@/hooks/use-toast", () => ({
  toast: vi.fn(),
  useToast: () => ({ toast: vi.fn(), dismiss: vi.fn(), toasts: [] }),
}));

vi.mock("framer-motion", async () => {
  const { mockFramerMotion } = await import("@/test/mockFramerMotion");
  return mockFramerMotion();
});

import { workflowApi } from "@/lib/api/workflows";
import { WorkflowsView } from "../WorkflowsView";

function renderWithProviders(ui: React.ReactElement) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <TooltipProvider>
        <ConfirmarRecusando>{ui}</ConfirmarRecusando>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

describe("WorkflowsView", () => {
  it("renders heading", async () => {
    renderWithProviders(<WorkflowsView />);
    await waitFor(() => {
      expect(screen.getByText("Workflows de Automação")).toBeInTheDocument();
    });
  });

  it("renders create button", async () => {
    renderWithProviders(<WorkflowsView />);
    await waitFor(() => {
      expect(screen.getByText("Novo Workflow")).toBeInTheDocument();
    });
  });

  it("shows workflow cards when data loads", async () => {
    renderWithProviders(<WorkflowsView />);
    await waitFor(() => {
      expect(screen.getByText("Test Workflow")).toBeInTheDocument();
    });
  });

  it("avisa da conta de e-mail só na automação da própria pessoa", async () => {
    conta.tem = false;
    const passo = [{ id: "e", type: "email", label: "Escrever", config: {} }];
    const base = { description: "", status: "active", steps: passo, config: {}, workflow_runs: [] };
    vi.mocked(workflowApi.list).mockResolvedValueOnce([
      { ...base, id: "m", name: "Minha", user_id: "u1" },
      { ...base, id: "o", name: "De outra pessoa", user_id: "u2" },
    ] as unknown as Awaited<ReturnType<typeof workflowApi.list>>);
    renderWithProviders(<WorkflowsView />);
    const avisos = await screen.findAllByText(/passo de e-mail vai falhar/);
    expect(avisos).toHaveLength(1);
    expect(avisos[0].parentElement).toHaveTextContent("Minha");
    conta.tem = undefined;
  });
});
