import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { createElement } from "react";
import type { Tables } from "@/integrations/supabase/types";
import { TooltipProvider } from "@/components/ui/tooltip";

vi.mock("@/integrations/supabase/client", () => ({
  supabase: { functions: { invoke: vi.fn() } },
}));
vi.mock("@/integrations/supabase/withOrg", () => ({
  db: {
    from: () => ({
      select: () => ({
        eq: () => ({
          order: () => ({
            limit: () => Promise.resolve({ data: linhas(), error: null }),
          }),
        }),
      }),
    }),
  },
}));
vi.mock("@/lib/write-guard", () => ({ exigirLinhaGravada: vi.fn() }));

const dados = vi.hoisted(() => ({ valor: [] as unknown[] }));
vi.mock("@/lib/campaign-start", () => ({ situacaoDeInicio: () => "sem-data" }));

import { CampaignRecipientsDrawer } from "../CampaignRecipientsDrawer";

function linhas() {
  return dados.valor;
}

const campanha = { id: "c1", name: "Q4 Industria", start_date: null } as unknown as Tables<"campaigns">;

function envolver(no: ReactNode) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return createElement(
    QueryClientProvider,
    { client: qc },
    createElement(TooltipProvider, null, no),
  );
}

beforeEach(() => {
  dados.valor = [];
});

describe("CampaignRecipientsDrawer", () => {
  it("mostra estado vazio quando a campanha nao tem destinatarios", async () => {
    render(envolver(createElement(CampaignRecipientsDrawer, { campaign: campanha, onClose: () => {}, canEdit: true })));
    await waitFor(() => expect(screen.getByText("Nenhum destinatário")).toBeTruthy());
  });

  it("mostra o badge de verificacao em cada destinatario com e-mail", async () => {
    dados.valor = [
      {
        id: "r1",
        email: "ana@exemplo.com",
        full_name: "Ana Souza",
        status: "pending",
        current_step: 0,
        next_action_at: null,
        sequence_completed_at: null,
      },
    ];
    render(envolver(createElement(CampaignRecipientsDrawer, { campaign: campanha, onClose: () => {}, canEdit: true })));
    await waitFor(() =>
      expect(screen.getByLabelText("Verificar entregabilidade de ana@exemplo.com")).toBeTruthy(),
    );
  });

  it("nao oferece verificacao quando o destinatario nao tem e-mail", async () => {
    dados.valor = [
      {
        id: "r2",
        email: null,
        full_name: "Sem Email",
        status: "failed",
        current_step: 1,
        next_action_at: null,
        sequence_completed_at: null,
      },
    ];
    render(envolver(createElement(CampaignRecipientsDrawer, { campaign: campanha, onClose: () => {}, canEdit: true })));
    await waitFor(() => expect(screen.getByText("Sem Email")).toBeTruthy());
    expect(screen.queryByLabelText(/Verificar entregabilidade/)).toBeNull();
  });
});