import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import type { MockInstance } from "vitest";
import { act, render, screen, fireEvent, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { SupabaseCall } from "@/test/mockSupabaseClient";

const { invokeMock, updateMock, toastMock } = vi.hoisted(() => ({
  invokeMock: vi.fn(),
  // O wrapper `db` de withOrg acrescenta `.eq("organization_id", ...)` antes do
  // `.eq("id", ...)` do componente, entao a cadeia tem DOIS `eq`. O mock precisa
  // ser encadeavel e aguardavel em qualquer ponto; com um `eq` so que ja
  // resolvia a promise, o segundo `.eq` caia em `undefined` e o componente ia
  // para o `catch` sem invalidar as consultas.
  updateMock: vi.fn(() => {
    const cadeia: Record<string, unknown> = {};
    cadeia.eq = vi.fn(() => cadeia);
    // A escrita devolve a linha afetada: sem ela o guard `exigirLinhaGravada`
    // interpreta sucesso com zero linhas como bloqueio da RLS.
    cadeia.select = vi.fn(() => cadeia);
    cadeia.then = (
      onFulfilled?: (v: { data: { id: string }[]; error: null }) => unknown,
      onRejected?: (r: unknown) => unknown,
    ) =>
      Promise.resolve({ data: [{ id: "comp-1" }], error: null }).then(
        onFulfilled,
        onRejected,
      );
    return cadeia;
  }),
  toastMock: vi.fn(),
}));
const chamadas = vi.hoisted(() => [] as SupabaseCall[]);

vi.mock("@/integrations/supabase/client", async () => {
  const { createSupabaseClientMock } = await import("@/test/mockSupabaseClient");
  return {
    supabase: createSupabaseClientMock({
      calls: chamadas,
      extra: {
        functions: { invoke: invokeMock },
        // useDescobrirPaginasWebScrape (E078) chama getSession antes do fetch.
        auth: { getSession: vi.fn(async () => ({ data: { session: { access_token: "t" } }, error: null })) },
      },
      builderOverrides: { update: updateMock },
    }),
  };
});

vi.mock("@/hooks/use-toast", () => ({
  toast: toastMock,
  useToast: () => ({ toast: toastMock, dismiss: vi.fn(), toasts: [] }),
}));

vi.mock("@/contexts/active-org-context", () => ({
  useActiveOrganization: () => ({
    activeOrgId: "org-1",
    activeOrg: null,
    setActive: vi.fn(),
  }),
}));

vi.mock("@/hooks/useCompanyDetails", () => ({
  useCompanyDetails: () => ({
    data: {
      contacts: [
        {
          id: "c1",
          full_name: "Maria Silva",
          role: "CEO",
          email: "maria@alfa.com.br",
          linkedin_url: null,
          confidence_score: 90,
        },
      ],
      signals: [],
      timeline: [],
      technologies: [],
    },
    isLoading: false,
  }),
}));

vi.mock("@/components/lux/CompanyOpenHours", () => ({
  CompanyOpenHours: () => null,
}));
vi.mock("@/components/lux/CompanyReviewsList", () => ({
  CompanyReviewsList: () => null,
}));

vi.mock("framer-motion", async () => {
  const { mockFramerMotion } = await import("@/test/mockFramerMotion");
  return mockFramerMotion();
});

import { CompanyDetailModal } from "../CompanyDetailModal";
import { setActiveOrgId } from "@/integrations/supabase/withOrg";

const ORG = "org-1";

const CNPJ_VALIDO = "11222333000181";

const baseCompany = {
  id: "comp-1",
  name: "Alfa Ltda",
  cnpj: CNPJ_VALIDO,
  sector: "",
  location: "",
  ipcScore: 80,
  source: "manual",
  website: "https://alfa.com.br/painel",
  employees: "",
  revenue: "1M",
  enriched: false,
  starred: false,
};

const enrichPayload = {
  name: "Alfa Ltda",
  alias: null,
  status: "ATIVA",
  size: "ME",
  sector: "Tecnologia",
  cnae_code: "6201500",
  location: "Sao Paulo/SP",
  address: "Av. Paulista 100",
  phone: "11999999999",
  email: "contato@alfa.com.br",
  members: [],
  activities: [],
  source: "cnpj-ws",
  fetched_at: "2026-11-25T00:00:00Z",
};

let openSpy: MockInstance<(url?: string | URL, target?: string, features?: string) => Window | null>;

function renderModal(overrides: Record<string, unknown> = {}) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const invalidateSpy = vi.spyOn(qc, "invalidateQueries");
  const utils = render(
    <QueryClientProvider client={qc}>
      <CompanyDetailModal
        company={{ ...baseCompany, ...overrides } as never}
        open
        onOpenChange={vi.fn()}
      />
    </QueryClientProvider>,
  );
  return { ...utils, invalidateSpy };
}

describe("CompanyDetailModal — identidade da empresa (E054 / I05-I15)", () => {
  beforeEach(() => setActiveOrgId(ORG));
  afterEach(() => setActiveOrgId(null));

  // O logo vinha de logo.clearbit.com, que a CSP bloqueia: a ficha mostrava
  // icone padrao para sempre. Agora sao as iniciais da propria empresa.
  it("mostra as iniciais da empresa no lugar do logo externo", () => {
    renderModal();
    expect(screen.getByText("AL")).toBeInTheDocument();
    const html = document.body.innerHTML;
    expect(html).not.toContain("clearbit");
    expect(html).not.toMatch(/logo\.(clearbit|google|favicon)/i);
  });

  it("empresa sem nome cai no icone padrao, sem quebrar", () => {
    renderModal({ name: "" });
    // Nao deve aparecer texto de iniciais vazio nem erro de renderizacao.
    expect(screen.queryByText("AL")).toBeNull();
  });
});

describe("CompanyDetailModal — empresa sem CNPJ (E101)", () => {
  beforeEach(() => setActiveOrgId(ORG));
  afterEach(() => setActiveOrgId(null));

  const abrir = (cnpj: string | null, onEditarEmpresa: () => void) =>
    render(
      <QueryClientProvider client={new QueryClient()}>
        <CompanyDetailModal
          company={{ ...baseCompany, cnpj } as never}
          open
          onOpenChange={vi.fn()}
          onEditarEmpresa={onEditarEmpresa}
        />
      </QueryClientProvider>,
    );

  it("o botao Preencher CNPJ leva ao cadastro da empresa", () => {
    const onEditarEmpresa = vi.fn();
    abrir(null, onEditarEmpresa);
    fireEvent.click(screen.getByRole("button", { name: "Preencher CNPJ" }));
    expect(onEditarEmpresa).toHaveBeenCalledOnce();
  });

  it("com CNPJ preenchido o botao nao aparece", () => {
    abrir("11222333000181", vi.fn());
    expect(screen.queryByRole("button", { name: "Preencher CNPJ" })).toBeNull();
  });
});

describe("CompanyDetailModal — acoes do rodape", () => {
  beforeEach(() => {
    invokeMock.mockReset();
    updateMock.mockClear();
    toastMock.mockClear();
    chamadas.length = 0;
    setActiveOrgId(ORG);
    openSpy = vi.spyOn(window, "open").mockImplementation(() => null);
  });

  it("le os dados do Google Meu Negocio escopados pela organizacao ativa", async () => {
    renderModal();

    await waitFor(() =>
      expect(
        chamadas.some(
          (c) => c.table === "companies" && c.method === "maybeSingle",
        ),
      ).toBe(true),
    );
    expect(chamadas).toContainEqual({
      table: "companies",
      method: "eq",
      args: ["organization_id", ORG],
    });
    expect(chamadas).toContainEqual({
      table: "companies",
      method: "is",
      args: ["deleted_at", null],
    });
  });

  afterEach(() => {
    openSpy.mockRestore();
  });

  it("nao exibe mais o botao Iniciar Sequencia (sem motor de sequencias)", () => {
    renderModal();
    expect(screen.getByRole("button", { name: /Enviar Email/ })).toBeTruthy();
    expect(screen.queryByText(/Iniciar Sequ/i)).toBeNull();
  });

  it("Enviar Email abre o cliente de e-mail do contato principal", () => {
    renderModal();
    fireEvent.click(screen.getByRole("button", { name: /Enviar Email/ }));
    expect(openSpy).toHaveBeenCalledWith(
      "mailto:maria@alfa.com.br",
      "_blank",
      "noopener,noreferrer",
    );
  });

  it("Visitar Site abre o site da empresa", () => {
    renderModal();
    fireEvent.click(screen.getByRole("button", { name: /Visitar Site/ }));
    expect(openSpy).toHaveBeenCalledWith(
      baseCompany.website,
      "_blank",
      "noopener,noreferrer",
    );
  });

  it("Adicionar ao CRM sincroniza a empresa pelo hubspot-sync", async () => {
    invokeMock.mockResolvedValue({
      data: {
        org_id: "org-1",
        companies_synced: 1,
        created: 1,
        updated: 0,
        failed: 0,
      },
      error: null,
    });
    renderModal();

    fireEvent.click(screen.getByRole("button", { name: /Adicionar ao CRM/ }));

    await waitFor(() =>
      expect(invokeMock).toHaveBeenCalledWith("hubspot-sync", {
        body: { org_id: "org-1", company_id: "comp-1" },
      }),
    );
    await waitFor(() =>
      expect(toastMock).toHaveBeenCalledWith(
        expect.objectContaining({ title: "Empresa criada no CRM" }),
      ),
    );
  });

  it("Adicionar ao CRM mostra o motivo real quando o HubSpot nao esta configurado", async () => {
    invokeMock.mockResolvedValue({
      data: null,
      error: {
        message: "Edge Function returned a non-2xx status code",
        context: {
          json: () =>
            Promise.resolve({ error: "HubSpot nao configurado para esta org" }),
        },
      },
    });
    renderModal();

    fireEvent.click(screen.getByRole("button", { name: /Adicionar ao CRM/ }));

    await waitFor(() =>
      expect(toastMock).toHaveBeenCalledWith(
        expect.objectContaining({
          title: "Erro ao enviar ao CRM",
          description: "HubSpot nao configurado para esta org",
          variant: "destructive",
        }),
      ),
    );
  });

  it("E078: Buscar Contato no Site dispara a descoberta ao ser clicado", async () => {
    // Sem mock, o `fetch` real sai para a rede e o teste cai com ENOTFOUND
    // em CI. Este mock devolve uma resposta vazia, que basta para provar o clique.
    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(new Response(JSON.stringify({ encontradas: 0, enfileiradas: [], falhas: [], paginas: [] }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }));
    renderModal();

    const btn = screen.getByRole("button", { name: /Buscar Contato no Site/ });
    expect(btn).toBeEnabled();
    await act(async () => { fireEvent.click(btn); });

    // A descoberta passa por fetch (useDescobrirPaginasWebScrape) ou cai no
    // aviso de falha; o que nao pode e o clique nao fazer nada.
    await waitFor(() => {
      expect(fetchSpy.mock.calls.some((c) => String(c[0]).includes("web-scrape-discover"))).toBe(true);
    });
    fetchSpy.mockRestore();
  });

  it("E078: empresa sem site deixa o botao desligado", () => {
    renderModal({ website: undefined });
    expect(screen.getByRole("button", { name: /Buscar Contato no Site/ })).toBeDisabled();
  });

  it("Enriquecer sem CNPJ avisa e nao chama o provedor", async () => {
    renderModal({ cnpj: undefined });
    fireEvent.click(screen.getByRole("button", { name: /Enriquecer/ }));

    await waitFor(() =>
      expect(toastMock).toHaveBeenCalledWith(
        expect.objectContaining({
          title: "CNPJ não cadastrado",
          variant: "destructive",
        }),
      ),
    );
    expect(invokeMock).not.toHaveBeenCalled();
  });

  it("Enriquecer preenche apenas os campos vazios com os dados do CNPJ", async () => {
    invokeMock.mockResolvedValue({
      data: { data: enrichPayload },
      error: null,
    });
    const { invalidateSpy } = renderModal();

    fireEvent.click(screen.getByRole("button", { name: /Enriquecer/ }));

    await waitFor(() =>
      expect(invokeMock).toHaveBeenCalledWith("cnpj-enrich", {
        body: { cnpj: CNPJ_VALIDO },
      }),
    );
    await waitFor(() =>
      expect(updateMock).toHaveBeenCalledWith({
        sector: "Tecnologia (CNAE 6201500)",
        location: "Sao Paulo/SP",
        email: "contato@alfa.com.br",
        phone: "11999999999",
        employees: "ME",
        enriched: true,
      }),
    );
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: ["companies-list"],
    });
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: ["company-details", "comp-1"],
    });
  });

  it("Enriquecer nao sobrescreve campos ja preenchidos", async () => {
    invokeMock.mockResolvedValue({
      data: { data: enrichPayload },
      error: null,
    });
    renderModal({
      sector: "Varejo",
      location: "Rio de Janeiro/RJ",
      email: "ja@alfa.com.br",
      phone: "1133334444",
      employees: "Media",
    });

    fireEvent.click(screen.getByRole("button", { name: /Enriquecer/ }));

    await waitFor(() =>
      expect(updateMock).toHaveBeenCalledWith({ enriched: true }),
    );
  });
});
