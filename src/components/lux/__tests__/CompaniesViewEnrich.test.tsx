import type { ReactNode } from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ConfirmProvider } from "@/hooks/useConfirm";

const toast = vi.hoisted(() => vi.fn());
const enrich = vi.hoisted(() => vi.fn());
const state = vi.hoisted(() => ({
  rows: [] as unknown[],
  updates: [] as Record<string, unknown>[],
}));

vi.mock("@/hooks/use-toast", () => ({ useToast: () => ({ toast }) }));
vi.mock("@/contexts/demo-context", () => ({
  useDemo: () => ({ isDemoMode: false }),
}));
vi.mock("@/contexts/active-org-context", () => ({
  useActiveOrganization: () => ({ activeOrgId: "org-1" }),
}));
vi.mock("@/hooks/usePermissions", () => ({ useCan: () => true }));
vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }));
vi.mock("@/hooks/useCnpjEnrich", () => ({ useCnpjEnrich: () => ({ enrich }) }));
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

/** Cadeia do PostgREST que guarda o payload de cada UPDATE. */
function chainable(): unknown {
  const target = () => undefined;
  let wrote = false;
  const proxy: unknown = new Proxy(target, {
    get(_t, prop) {
      if (prop === "then") {
        return (resolve: (v: unknown) => void) =>
          Promise.resolve(
            wrote
              ? { data: [{ id: "c1" }], error: null }
              : { data: state.rows, error: null, count: state.rows.length },
          ).then(resolve);
      }
      if (prop === "update") {
        return (payload: Record<string, unknown>) => {
          wrote = true;
          state.updates.push(payload);
          return proxy;
        };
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
  supabase: {
    from: () => chainable(),
    auth: {
      getSession: async () => ({ data: { session: null }, error: null }),
    },
  },
}));
vi.mock("framer-motion", async () => {
  const { mockFramerMotion } = await import("@/test/mockFramerMotion");
  return mockFramerMotion();
});

const { CompaniesView } = await import("../CompaniesView");

const criarWrapper = () => {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={qc}>
      <ConfirmProvider>
        <TooltipProvider>{children}</TooltipProvider>
      </ConfirmProvider>
    </QueryClientProvider>
  );
};

const empresa = (over: Record<string, unknown> = {}) => ({
  id: "c1",
  name: "Alfa Ltda",
  sector: null,
  location: null,
  ipc_score: 80,
  source: "manual",
  website: null,
  employees: null,
  revenue: null,
  email: null,
  phone: null,
  enriched: false,
  starred: false,
  version: 3,
  organization_id: "org-1",
  cnpj: "11444777000161",
  ...over,
});

beforeEach(() => {
  toast.mockClear();
  enrich.mockReset();
  state.rows = [empresa()];
  state.updates = [];
});

describe("CompaniesView — enriquecer em massa chama o provedor (A-113)", () => {
  it("consulta o CNPJ no provedor e grava só o que voltou, com version", async () => {
    enrich.mockResolvedValue({
      cnpj: "11444777000161",
      name: "Alfa Ltda",
      sector: "Tecnologia",
      cnae_code: "6201501",
      location: "São Paulo, SP",
      email: "contato@alfa.com.br",
      phone: null,
      size: null,
    });
    render(<CompaniesView />, { wrapper: criarWrapper() });

    await screen.findByText("Alfa Ltda");
    fireEvent.click(screen.getAllByRole("checkbox")[1]);
    fireEvent.click(await screen.findByRole("button", { name: /Enriquecer/ }));

    await waitFor(() => expect(enrich).toHaveBeenCalledWith("11444777000161"));
    await waitFor(() => expect(state.updates.length).toBe(1));
    expect(state.updates[0]).toEqual({
      sector: "Tecnologia (CNAE 6201501)",
      location: "São Paulo, SP",
      email: "contato@alfa.com.br",
      enriched: true,
      version: 3,
    });
    const aviso = toast.mock.calls.at(-1)?.[0] as {
      title?: string;
      description?: string;
    };
    expect(aviso.title).toBe("Enriquecimento concluído");
    expect(aviso.description).toContain("1 enriquecida(s)");
  });

  it("nao marca como enriquecida a empresa sem CNPJ cadastrado", async () => {
    state.rows = [empresa({ cnpj: null })];
    render(<CompaniesView />, { wrapper: criarWrapper() });

    await screen.findByText("Alfa Ltda");
    fireEvent.click(screen.getAllByRole("checkbox")[1]);
    fireEvent.click(await screen.findByRole("button", { name: /Enriquecer/ }));

    await waitFor(() => expect(toast).toHaveBeenCalled());
    expect(enrich).not.toHaveBeenCalled();
    expect(state.updates).toEqual([]);
    const aviso = toast.mock.calls.at(-1)?.[0] as {
      title?: string;
      description?: string;
      variant?: string;
    };
    expect(aviso.title).toBe("Nada foi enriquecido");
    expect(aviso.description).toContain("1 sem CNPJ cadastrado");
    expect(aviso.variant).toBe("destructive");
  });

  it("nao marca como enriquecida quando o provedor nao devolve dado", async () => {
    enrich.mockResolvedValue(null);
    render(<CompaniesView />, { wrapper: criarWrapper() });

    await screen.findByText("Alfa Ltda");
    fireEvent.click(screen.getAllByRole("checkbox")[1]);
    fireEvent.click(await screen.findByRole("button", { name: /Enriquecer/ }));

    await waitFor(() => expect(enrich).toHaveBeenCalled());
    await waitFor(() => expect(toast).toHaveBeenCalled());
    expect(state.updates).toEqual([]);
    const aviso = toast.mock.calls.at(-1)?.[0] as { description?: string };
    expect(aviso.description).toContain("1 sem retorno do provedor");
  });
});
