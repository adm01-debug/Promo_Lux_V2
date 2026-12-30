import type { ReactNode } from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ConfirmProvider } from "@/hooks/useConfirm";

const toast = vi.hoisted(() => vi.fn());
const state = vi.hoisted(() => ({
  rows: [] as unknown[],
  writeError: null as null | { message: string },
  mode: "select" as "select" | "write",
}));

vi.mock("@/hooks/use-toast", () => ({ useToast: () => ({ toast }) }));
const reportarErroNoNavegador = vi.fn();
vi.mock("@/lib/reportarErroNoNavegador", () => ({
  reportarErroNoNavegador: (...args: unknown[]) => reportarErroNoNavegador(...args),
}));
vi.mock("@/contexts/demo-context", () => ({ useDemo: () => ({ isDemoMode: false }) }));
vi.mock("@/contexts/active-org-context", () => ({
  useActiveOrganization: () => ({ activeOrgId: "org-1" }),
}));
vi.mock("@/hooks/usePermissions", () => ({ useCan: () => true }));
vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }));
vi.mock("@/hooks/usePersistedFilters", () => ({
  usePersistedFilters: () => [
    {
      search: "",
      selectedSectors: new Set(),
      selectedLocations: new Set(),
      selectedSources: new Set(),
      selectedStatus: new Set(),
      selectedScores: new Set(),
    },
    vi.fn(),
    vi.fn(),
  ],
}));

// Cadeia do PostgREST: qualquer método devolve a própria cadeia e o `await`
// resolve com o resultado definido em `state`.
function chainable(): unknown {
  const target = () => undefined;
  // Uma cadeia que ja escreveu continua sendo escrita mesmo pedindo o retorno
  // com `.select(...)` depois do `delete`/`update`.
  let wrote = false;
  const proxy: unknown = new Proxy(target, {
    get(_t, prop) {
      if (prop === "then") {
        return (resolve: (v: unknown) => void) =>
          Promise.resolve(
            !wrote && state.mode === "select"
              ? { data: state.rows, error: null, count: state.rows.length }
              // Escrita bem-sucedida devolve a linha afetada (item 137): sem ela
              // o guard da tela trataria o sucesso como bloqueio.
              : { data: state.writeError ? null : [{ id: "c1" }], error: state.writeError },
          ).then(resolve);
      }
      if (prop === "select" && !wrote) state.mode = "select";
      if (prop === "delete" || prop === "update") { wrote = true; state.mode = "write"; }
      if (prop === "eq" || prop === "in" || prop === "is" || prop === "order" || prop === "range") {
        return () => proxy;
      }
      return () => proxy;
    },
    apply() {
      return proxy;
    },
  });
  return proxy;
}

vi.mock("@/integrations/supabase/withOrg", () => ({
  db: { from: () => chainable() },
  ensureSameOrg: () => true,
  getActiveOrgId: () => "org-1",
}));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: { from: () => chainable(), auth: { getSession: async () => ({ data: { session: null }, error: null }) } },
}));

vi.mock("framer-motion", async () => {
  const { mockFramerMotion } = await import("@/test/mockFramerMotion");
  return mockFramerMotion();
});

const { CompaniesView } = await import("../CompaniesView");

const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={qc}>
    <ConfirmProvider>
      <TooltipProvider>{children}</TooltipProvider>
    </ConfirmProvider>
  </QueryClientProvider>
);

const empresa = {
  id: "c1",
  name: "Alfa Ltda",
  sector: "Tech",
  location: "São Paulo, SP",
  ipc_score: 80,
  source: "manual",
  website: null,
  employees: "10-50",
  revenue: null,
  email: null,
  phone: null,
  enriched: false,
  starred: false,
  version: 1,
  organization_id: "org-1",
};

beforeEach(() => {
  toast.mockClear();
  state.rows = [empresa];
  state.writeError = null;
  state.mode = "select";
});

describe("CompaniesView — falha ao excluir empresa (etapas 204/205)", () => {
  it("mostra um resumo e registra o detalhe quando a exclusão individual falha por permissão", async () => {
    reportarErroNoNavegador.mockClear();
    state.writeError = { message: 'new row violates row-level security policy for table "companies"' };
    render(<CompaniesView />, { wrapper });

    await screen.findByText("Alfa Ltda");
    fireEvent.click(screen.getAllByTitle("Excluir")[0]);
    fireEvent.click(await screen.findByRole("button", { name: "Excluir" }));

    await waitFor(() => expect(toast).toHaveBeenCalled());
    const aviso = toast.mock.calls.at(-1)?.[0] as { description?: string; variant?: string };
    expect(aviso.description).toBe("Sem permissão para excluir esta empresa.");
    expect(aviso.variant).toBe("destructive");
    expect(reportarErroNoNavegador).toHaveBeenCalledWith(
      "excluir empresa",
      {
        empresa_id: "c1",
        erro: expect.objectContaining({ message: expect.stringContaining("row-level security") }),
      },
    );
  });

  it("não promete motivo técnico: falha genérica vira resumo neutro", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    state.writeError = { message: "connection reset by peer" };
    render(<CompaniesView />, { wrapper });

    await screen.findByText("Alfa Ltda");
    fireEvent.click(screen.getAllByTitle("Excluir")[0]);
    fireEvent.click(await screen.findByRole("button", { name: "Excluir" }));

    await waitFor(() => expect(toast).toHaveBeenCalled());
    const aviso = toast.mock.calls.at(-1)?.[0] as { description?: string };
    expect(aviso.description).toBe("Não foi possível excluir a empresa agora. Tente novamente.");
  });

  it("invalida os indicadores do painel depois da exclusão em lote", async () => {
    state.writeError = null;
    const spy = vi.spyOn(qc, "invalidateQueries");
    render(<CompaniesView />, { wrapper });

    await screen.findByText("Alfa Ltda");
    fireEvent.click(screen.getAllByRole("checkbox")[1]);
    fireEvent.click(await screen.findByRole("button", { name: /Remover/ }));
    // Etapa 263: a exclusão em lote passa por confirmação
    expect(await screen.findByText(/Excluir 1 empresa/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /^Excluir 1$/ }));

    await waitFor(() =>
      expect(spy.mock.calls.some(([arg]) => JSON.stringify(arg?.queryKey) === JSON.stringify(["dashboard-stats"]))).toBe(true),
    );
    spy.mockRestore();
  });
});