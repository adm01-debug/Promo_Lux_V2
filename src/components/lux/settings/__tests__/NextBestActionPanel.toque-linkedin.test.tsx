import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

const from = vi.hoisted(() => vi.fn());
const rpc = vi.hoisted(() => vi.fn());
const toastWarning = vi.hoisted(() => vi.fn());

vi.mock("@/integrations/supabase/client", () => ({ supabase: { from, rpc } }));
vi.mock("@/integrations/supabase/withOrg", () => ({ db: { from } }));
vi.mock("@/contexts/active-org-context", () => ({
  useActiveOrganization: () => ({ activeOrgId: "org-1" }),
}));
vi.mock("sonner", () => ({ toast: { warning: toastWarning, success: vi.fn(), error: vi.fn() } }));

import { NextBestActionPanel } from "../NextBestActionPanel";

const linha = {
  id: "nba-1",
  deal_id: "deal-1",
  deal_title: "Kit fim de ano",
  deal_value: 12000,
  stage_name: "Proposta",
  stakeholder_id: "stk-1",
  stakeholder_name: "Ana Souza",
  stakeholder_email: "ana@exemplo.com",
  stakeholder_phone: null,
  stakeholder_linkedin: "https://www.linkedin.com/in/anasouza",
  action_type: "linkedin" as const,
  channel: "linkedin" as const,
  priority: 80,
  reason: "12 dias sem contato",
  days_since_contact: 12,
  win_probability: 40,
  suggested_at: "2026-12-23T10:00:00.000Z",
  dismissed_at: null,
};

function montar() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <NextBestActionPanel />
    </QueryClientProvider>,
  );
}

describe("NextBestActionPanel - toque de LinkedIn (item 16 da matriz)", () => {
  beforeEach(() => {
    from.mockReset();
    rpc.mockReset();
    toastWarning.mockReset();
  });

  it("abrir o perfil registra a atividade do tipo linkedin no negocio", async () => {
    const insert = vi.fn().mockResolvedValue({ error: null });
    from.mockReturnValue({ insert });
    rpc.mockResolvedValue({ data: [linha], error: null });

    montar();

    const link = await screen.findByRole("link", { name: /Ana Souza/i });
    expect(link).toHaveAttribute("href", linha.stakeholder_linkedin);

    fireEvent.click(link);

    await waitFor(() => expect(insert).toHaveBeenCalledTimes(1));
    expect(from).toHaveBeenCalledWith("deal_activities");
    expect(insert).toHaveBeenCalledWith(
      expect.objectContaining({
        deal_id: "deal-1",
        type: "linkedin",
        title: "Toque no LinkedIn: Ana Souza",
        metadata: { kind: "linkedin_touch", canal: "linkedin" },
      }),
    );
    expect(toastWarning).not.toHaveBeenCalled();
  });

  it("falha ao registrar apenas avisa, sem impedir a abordagem", async () => {
    const insert = vi.fn().mockResolvedValue({ error: { message: "permissao negada" } });
    from.mockReturnValue({ insert });
    rpc.mockResolvedValue({ data: [linha], error: null });

    montar();

    fireEvent.click(await screen.findByRole("link", { name: /Ana Souza/i }));

    await waitFor(() => expect(toastWarning).toHaveBeenCalledTimes(1));
    expect(toastWarning.mock.calls[0][0]).toMatch(/nao foi possivel registrar/i);
  });
});