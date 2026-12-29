import { describe, it, expect, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { TooltipProvider } from "@/components/ui/tooltip";

/** E099 (O23-companyNome): o diálogo de edição diz de que empresa é o contato. */

const contato = {
  id: "s1",
  full_name: "Maria Souza",
  role: "Compradora",
  department: "Compras",
  email: "maria@acme.test",
  phone: null,
  linkedin_url: null,
  tags: [],
  notes: null,
};

vi.mock("@/integrations/supabase/withOrg", () => {
  const consulta = () => {
    let colunas = "";
    let unico = false;
    const alvo: Record<string, unknown> = {
      select: (c: string) => {
        colunas = c;
        return alvo;
      },
      maybeSingle: () => {
        unico = true;
        return alvo;
      },
      then: (ok: (v: unknown) => unknown) => {
        // Como no PostgREST, a empresa só vem se a consulta pedir o vínculo.
        const linha = colunas.includes("companies(name)")
          ? { ...contato, companies: { name: "Acme" } }
          : contato;
        return Promise.resolve({
          data: unico ? linha : [contato],
          error: null,
          count: 1,
        }).then(ok);
      },
    };
    for (const m of [
      "eq",
      "is",
      "not",
      "in",
      "or",
      "order",
      "limit",
      "range",
    ]) {
      alvo[m] = () => alvo;
    }
    return alvo;
  };
  return {
    db: { from: consulta },
    ensureSameOrg: () => null,
    getActiveOrgId: () => "org-teste",
  };
});

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: () => ({
      select: () => ({
        order: () => ({
          limit: () => Promise.resolve({ data: [], error: null }),
        }),
      }),
    }),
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

const { StakeholderFinderView } = await import("../StakeholderFinderView");

describe("StakeholderFinderView — edição de contato", () => {
  it("contato da Acme abre o diálogo com 'de Acme'", async () => {
    const qc = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    render(
      <QueryClientProvider client={qc}>
        <TooltipProvider>
          <StakeholderFinderView />
        </TooltipProvider>
      </QueryClientProvider>,
    );

    fireEvent.click(
      await screen.findByRole("button", { name: "Editar Maria Souza" }),
    );

    expect(await screen.findByRole("dialog")).toHaveTextContent("de Acme");
  });
});
