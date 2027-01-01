import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor, fireEvent, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { SupabaseCall } from "@/test/mockSupabaseClient";

// Lista de campanhas devolvida pela consulta — mutável para os testes cobrirem
// tanto a lista cheia quanto o estado vazio.
const campanhasMock = vi.hoisted(() => ({ dados: [] as Record<string, unknown>[] }));
const chamadas = vi.hoisted(() => [] as SupabaseCall[]);
const disparar = vi.hoisted(() => vi.fn());

vi.mock("@/integrations/supabase/client", async () => {
  const { createSupabaseClientMock } = await import("@/test/mockSupabaseClient");
  return {
    supabase: createSupabaseClientMock({
      result: () => ({ data: campanhasMock.dados, error: null, count: 7 }),
      calls: chamadas,
      extra: { functions: { invoke: disparar } },
    }),
  };
});

vi.mock("@/contexts/auth-context", () => ({
  useAuth: vi.fn(() => ({ user: { id: "u1" } })),
}));

vi.mock("@/hooks/usePermissions", () => ({
  useCan: () => true,
  usePermissions: () => ({ role: "admin", isAdmin: true, can: () => true }),
}));

vi.mock("@/contexts/demo-context", () => ({
  useDemo: () => ({ isDemoMode: false }),
}));

vi.mock("@/hooks/use-toast", () => ({
  toast: vi.fn(),
}));

vi.mock("framer-motion", async () => {
  const { mockFramerMotion } = await import("@/test/mockFramerMotion");
  return mockFramerMotion();
});

import { CampaignsView } from "../CampaignsView";
import { setActiveOrgId } from "@/integrations/supabase/withOrg";
import { ConfirmProvider } from "@/hooks/useConfirm";

const ORG = "org-teste-campanhas";

function renderWithProviders(ui: React.ReactElement) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      {/* A-094: excluir campanha pede confirmação. */}
      <TooltipProvider>
        <ConfirmProvider>{ui}</ConfirmProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

const CAMPANHA = {
  id: "c1",
  name: "Campanha Teste",
  status: "active",
  prospects: 100,
  sent: 80,
  opened: 40,
  replied: 10,
  meetings: 3,
  sequence: [],
  start_date: null,
  created_at: "2026-03-01",
  updated_at: "2026-04-01",
  user_id: "u1",
};

beforeEach(() => {
  campanhasMock.dados = [CAMPANHA];
  chamadas.length = 0;
  disparar.mockReset();
  disparar.mockReturnValue(new Promise(() => {}));
  setActiveOrgId(ORG);
});

describe("CampaignsView", () => {
  it("renders heading", async () => {
    renderWithProviders(<CampaignsView />);
    await waitFor(() => {
      expect(screen.getByText("Campanhas de Outreach")).toBeInTheDocument();
    });
  });

  it("renders create button", async () => {
    renderWithProviders(<CampaignsView />);
    await waitFor(() => {
      expect(screen.getByText("Nova Campanha")).toBeInTheDocument();
    });
  });

  it("anuncia qual visao esta ativa no alternador", async () => {
    renderWithProviders(<CampaignsView />);
    const campanhas = screen.getByRole("button", { name: "Campanhas" });
    const templates = screen.getByRole("button", { name: "Templates" });
    expect(campanhas).toHaveAttribute("aria-pressed", "true");
    expect(templates).toHaveAttribute("aria-pressed", "false");

    fireEvent.click(templates);

    expect(campanhas).toHaveAttribute("aria-pressed", "false");
    expect(templates).toHaveAttribute("aria-pressed", "true");
  });

  it("shows campaign card when data loads", async () => {
    renderWithProviders(<CampaignsView />);
    await waitFor(() => {
      expect(screen.getByText("Campanha Teste")).toBeInTheDocument();
    });
  });

  it("le as campanhas escopadas pela organizacao ativa e sem itens na lixeira", async () => {
    renderWithProviders(<CampaignsView />);
    await screen.findByText("Campanha Teste");

    expect(chamadas).toContainEqual({
      table: "campaigns",
      method: "eq",
      args: ["organization_id", ORG],
    });
    expect(chamadas).toContainEqual({
      table: "campaigns",
      method: "is",
      args: ["deleted_at", null],
    });
  });

  it("oferece criar a primeira campanha quando nao existe nenhuma", async () => {
    campanhasMock.dados = [];
    renderWithProviders(<CampaignsView />);

    const cta = await screen.findByRole("button", { name: /Criar campanha/i });
    expect(screen.getByText("Nenhuma campanha criada")).toBeInTheDocument();
    expect(screen.queryByText("Criar Campanha")).toBeNull();

    fireEvent.click(cta);

    await waitFor(() => {
      expect(screen.getByText("Criar Campanha")).toBeInTheDocument();
    });
  });
});

describe("CampaignsView — Enviar agora", () => {
  it("pede confirmacao com o nome e os destinatarios antes de disparar", async () => {
    renderWithProviders(<CampaignsView />);
    fireEvent.click(await screen.findByRole("button", { name: "Enviar agora" }));

    const dialogo = await screen.findByRole("alertdialog");
    expect(dialogo).toHaveTextContent("Enviar esta campanha agora?");
    expect(dialogo).toHaveTextContent('"Campanha Teste" tem 7 destinatário(s) aguardando envio.');
    expect(chamadas).toContainEqual({ table: "campaign_recipients", method: "eq", args: ["campaign_id", "c1"] });

    fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(disparar).not.toHaveBeenCalled();
  });

  it("gira e trava so a campanha que esta sendo enviada", async () => {
    campanhasMock.dados = [CAMPANHA, { ...CAMPANHA, id: "c2", name: "Outra campanha" }];
    renderWithProviders(<CampaignsView />);
    await screen.findByText("Outra campanha");
    // O mock do framer-motion remonta os cartões a cada render: reconsultar.
    const botao = (i: number) => screen.getAllByRole("button", { name: "Enviar agora" })[i];
    const confirmarEnvio = async (i: number) => {
      fireEvent.click(botao(i));
      const dialogo = await screen.findByRole("alertdialog");
      fireEvent.click(within(dialogo).getByRole("button", { name: "Enviar agora" }));
      await waitFor(() => expect(botao(i)).toBeDisabled());
    };

    await confirmarEnvio(0);
    expect(disparar).toHaveBeenCalledWith("campaign-dispatch", { body: { campaign_id: "c1" } });
    expect(botao(1)).toBeEnabled();

    // Um segundo envio não pode liberar o botão do primeiro.
    await confirmarEnvio(1);
    expect(botao(0)).toBeDisabled();
  });
});
