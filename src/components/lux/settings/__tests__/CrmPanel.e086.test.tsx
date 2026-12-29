import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

/**
 * E086 (G02-G6): conta que nasce no CRM externo é contada como `unmatched` e
 * antes sumia em silêncio — a tela dizia "sincronizado" e pronto. O painel
 * agora mostra quantas ficaram sem correspondente no LUX.
 */
const estado = vi.hoisted(() => ({
  integration: {
    id: "int-1",
    enabled: true,
    last_synced_at: "2026-12-01T10:00:00Z",
    config: { api_key: "segredo" },
  } as Record<string, unknown> | null,
  invoke: vi.fn(),
}));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: () => ({
      select: () => ({
        eq: () => ({
          eq: () => ({
            maybeSingle: async () => ({ data: estado.integration, error: null }),
          }),
        }),
      }),
      upsert: async () => ({ error: null }),
    }),
    auth: {
      getSession: async () => ({ data: { session: { access_token: "t" } } }),
    },
    functions: { invoke: estado.invoke },
  },
}));

vi.mock("@/contexts/active-org-context", () => ({
  useActiveOrganization: () => ({ activeOrgId: "org-1" }),
}));

vi.mock("@/lib/aviso", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

import { CrmPanel } from "../CrmPanel";

const conector = {
  provider: "pipedrive" as const,
  nome: "Pipedrive",
  emoji: "🟢",
  descricao: "CRM de vendas",
  funcao: "pipedrive-sync",
  campos: [{ chave: "api_key", rotulo: "Token", segredo: true }],
  campoObrigatorio: "api_key",
  ajuda: "Gere o token no Pipedrive.",
};

function renderizar() {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={qc}>
      <CrmPanel conector={conector as unknown as Parameters<typeof CrmPanel>[0]["conector"]} />
    </QueryClientProvider>,
  );
}

describe("CrmPanel — contas do CRM sem correspondente (E086)", () => {
  beforeEach(() => {
    estado.invoke.mockReset();
    estado.integration = {
      id: "int-1",
      enabled: true,
      last_synced_at: "2026-12-01T10:00:00Z",
      config: { api_key: "segredo" },
    };
  });

  it("mostra a quantidade de contas sem correspondente que a sincronizacao devolveu", async () => {
    estado.invoke.mockResolvedValue({
      data: {
        org_id: "org-1",
        action: "both",
        companies_synced: 10,
        pull: { companies_updated: 7, unmatched: 3, errors: [] },
      },
      error: null,
    });

    renderizar();
    const botao = await screen.findByRole("button", { name: /Sincronizar agora/i });
    fireEvent.click(botao);

    expect(await screen.findByText(/3 contas do CRM sem correspondente no LUX/i)).toBeTruthy();
  });

  it("nao avisa nada quando todas as contas tem correspondente", async () => {
    estado.invoke.mockResolvedValue({
      data: {
        org_id: "org-1",
        action: "both",
        companies_synced: 5,
        pull: { companies_updated: 5, unmatched: 0, errors: [] },
      },
      error: null,
    });

    renderizar();
    fireEvent.click(await screen.findByRole("button", { name: /Sincronizar agora/i }));

    await waitFor(() => expect(estado.invoke).toHaveBeenCalled());
    expect(screen.queryByText(/sem correspondente no LUX/i)).toBeNull();
  });

  it("envia action both na sincronizacao manual para o pull acontecer", async () => {
    estado.invoke.mockResolvedValue({ data: { companies_synced: 0 }, error: null });

    renderizar();
    fireEvent.click(await screen.findByRole("button", { name: /Sincronizar agora/i }));

    await waitFor(() =>
      expect(estado.invoke).toHaveBeenCalledWith("pipedrive-sync", {
        body: { org_id: "org-1", action: "both" },
      }),
    );
  });
});
