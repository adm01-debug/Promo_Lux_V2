import { describe, it, expect, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { TooltipProvider } from "@/components/ui/tooltip";

/**
 * E100: a tela de contatos mostra a gaveta completa. Já aconteceu de a tela
 * usar uma gaveta mais simples e o aviso "Não contatar" nunca aparecer.
 */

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

const historico = vi.fn();
vi.mock("@/hooks/useContactTimeline", () => ({
  useContactTimeline: (...a: unknown[]) => historico(...a),
}));

const { StakeholderFinderView } = await import("../StakeholderFinderView");

const abrirCartao = async () => {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={qc}>
      <TooltipProvider>
        <StakeholderFinderView />
      </TooltipProvider>
    </QueryClientProvider>,
  );
  fireEvent.click(await screen.findByText("Maria Souza"));
};

describe("StakeholderFinderView — histórico do contato", () => {
  it("abrir o cartão avisa que a pessoa não pode ser contatada", async () => {
    historico.mockReturnValue({
      data: {
        timeline: [
          {
            id: "c",
            action: "Consentimento revogado",
            type: "consent-gap",
            date: "02 mar 2026",
            detail: "",
          },
        ],
        resumo: {
          campanhas: 2,
          aberturas: 0,
          respostas: 0,
          bloqueado: true,
          motivoBloqueio: "Pediu descadastro",
        },
        negocios: 1,
        consentimentos: [],
      },
      isLoading: false,
      isError: false,
    });
    await abrirCartao();
    expect(
      await screen.findByText("Não contatar: Pediu descadastro"),
    ).toBeInTheDocument();
    expect(historico).toHaveBeenCalledWith(
      { id: "s1", email: "maria@acme.test" },
      true,
    );
  });

  it("falha na leitura aparece como erro, não como contato sem histórico", async () => {
    historico.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
    });
    await abrirCartao();
    expect(
      await screen.findByText(/Não foi possível carregar o histórico/),
    ).toBeInTheDocument();
  });
});
