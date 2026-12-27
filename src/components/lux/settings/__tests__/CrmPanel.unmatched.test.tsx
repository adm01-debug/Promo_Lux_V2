import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const { invokeMock, toastMock } = vi.hoisted(() => ({
  invokeMock: vi.fn(),
  toastMock: { success: vi.fn(), error: vi.fn() },
}));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: {
      getSession: async () => ({ data: { session: { access_token: "t" } } }),
    },
    from: () => ({
      select: () => ({
        eq: () => ({
          eq: () => ({
            maybeSingle: async () => ({
              data: {
                id: "i1",
                enabled: true,
                last_synced_at: "2026-01-01T00:00:00Z",
                config: { api_key: "k" },
              },
            }),
          }),
        }),
      }),
    }),
    functions: { invoke: invokeMock },
  },
}));

vi.mock("@/hooks/useActiveOrganization", () => ({
  useActiveOrganization: () => ({ activeOrgId: "o1" }),
}));

vi.mock("@/lib/aviso", () => ({ toast: toastMock }));

vi.mock("@tanstack/react-query", async (importOriginal) => {
  const real = await importOriginal<typeof import("@tanstack/react-query")>();
  return {
    ...real,
    useQuery: () => ({
      data: {
        id: "i1",
        enabled: true,
        last_synced_at: "2026-01-01T00:00:00Z",
        config: { api_key: "k" },
      },
      isLoading: false,
    }),
  };
});

import { CrmPanel } from "@/components/lux/settings/CrmPanel";
import { CONECTORES_CRM } from "@/components/lux/settings/crm-conectores";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

function renderPainel() {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={qc}>
      <CrmPanel conector={CONECTORES_CRM[0]} />
    </QueryClientProvider>,
  );
}

describe("CrmPanel - contas do CRM sem correspondente (E086)", () => {
  beforeEach(() => {
    invokeMock.mockReset();
    toastMock.success.mockClear();
    toastMock.error.mockClear();
  });

  it("mostra na tela e no aviso quantas contas do CRM ficaram sem correspondente", async () => {
    invokeMock.mockResolvedValue({
      data: {
        companies_synced: 10,
        companies_atualizadas: 7,
        deals_atualizados: 2,
        unmatched: 3,
        failed: 0,
      },
      error: null,
    });
    const user = userEvent.setup();
    renderPainel();
    await user.click(
      await screen.findByRole("button", { name: /sincronizar agora/i }),
    );

    expect(
      await screen.findByText(/3 conta\(s\) do CRM sem correspondente no LUX/i),
    ).toBeInTheDocument();
    await waitFor(() =>
      expect(toastMock.success).toHaveBeenCalledWith(
        expect.stringContaining("3 conta(s) do CRM sem correspondente no LUX"),
      ),
    );
  });

  it("sem contas sobrando, informa que tudo tem correspondente", async () => {
    invokeMock.mockResolvedValue({
      data: {
        companies_synced: 5,
        companies_atualizadas: 5,
        deals_atualizados: 0,
        unmatched: 0,
        failed: 0,
      },
      error: null,
    });
    const user = userEvent.setup();
    renderPainel();
    await user.click(
      await screen.findByRole("button", { name: /sincronizar agora/i }),
    );

    expect(
      await screen.findByText(/todas as contas do CRM tem correspondente/i),
    ).toBeInTheDocument();
  });

  it("o botao manual manda enviar e trazer (action both)", async () => {
    invokeMock.mockResolvedValue({
      data: { companies_synced: 1, unmatched: 0, failed: 0 },
      error: null,
    });
    const user = userEvent.setup();
    renderPainel();
    await user.click(
      await screen.findByRole("button", { name: /sincronizar agora/i }),
    );

    await waitFor(() =>
      expect(invokeMock).toHaveBeenCalledWith(
        CONECTORES_CRM[0].funcao,
        expect.objectContaining({
          body: expect.objectContaining({ action: "both" }),
        }),
      ),
    );
  });
});