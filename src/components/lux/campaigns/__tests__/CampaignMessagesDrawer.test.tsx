import { describe, it, expect, vi, beforeEach } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import type { Tables } from "@/integrations/supabase/types";
import type { CampaignMessageRow } from "@/hooks/useCampaignMessages";

const estado = vi.hoisted(() => ({
  valor: { data: [] as unknown[], isLoading: false, error: null as unknown, refetch: () => {}, isFetching: false },
}));

vi.mock("@/hooks/useCampaignMessages", () => ({
  CAMPAIGN_MESSAGES_LIMIT: 500,
  useCampaignMessages: () => estado.valor,
}));

import { CampaignMessagesDrawer } from "../CampaignMessagesDrawer";

const campanha = {
  id: "c1",
  name: "Q4 Industria",
  sequence: [
    { id: "s1", type: "email", label: "Email inicial" },
    { id: "s2", type: "wait", label: "Aguardar 3 dias" },
  ],
} as unknown as Tables<"campaigns">;

function mensagem(over: Partial<CampaignMessageRow>): CampaignMessageRow {
  return {
    id: "m1",
    subject: "Assunto",
    step_index: 0,
    delivery_status: "sent",
    sent_at: "2026-12-10T12:00:00.000Z",
    sending_started_at: null,
    send_error: null,
    provider: "gmail",
    recipient_id: "r1",
    campaign_recipients: { email: "ana@exemplo.com", full_name: "Ana Souza" },
    ...over,
  } as CampaignMessageRow;
}

beforeEach(() => {
  estado.valor = { data: [], isLoading: false, error: null, refetch: () => {}, isFetching: false };
});

describe("CampaignMessagesDrawer", () => {
  it("mostra estado vazio quando a campanha nunca disparou", () => {
    render(<CampaignMessagesDrawer campaign={campanha} onClose={() => {}} />);
    expect(screen.getByText("E-mails enviados")).toBeTruthy();
    expect(screen.getByText("Nenhum e-mail enviado")).toBeTruthy();
  });

  it("lista destinatario, etapa com o rotulo da sequencia e o erro da falha", () => {
    estado.valor = {
      ...estado.valor,
      data: [
        mensagem({ id: "m1" }),
        mensagem({
          id: "m2",
          subject: "Follow-up",
          step_index: 1,
          delivery_status: "failed",
          send_error: "SMTP 550 caixa cheia",
          campaign_recipients: { email: "bruno@exemplo.com", full_name: "Bruno Lima" },
        }),
      ],
    };
    render(<CampaignMessagesDrawer campaign={campanha} onClose={() => {}} />);

    expect(screen.getByText("1 enviado(s)")).toBeTruthy();
    expect(screen.getByText("1 falha(s)")).toBeTruthy();
    expect(screen.getByText("Ana Souza")).toBeTruthy();
    expect(screen.getByText("Etapa 1 — Email inicial")).toBeTruthy();
    expect(screen.getByText("Etapa 2 — Aguardar 3 dias")).toBeTruthy();
    expect(screen.getByText("SMTP 550 caixa cheia")).toBeTruthy();
  });

  it("filtro de falhas esconde o que foi enviado", () => {
    estado.valor = {
      ...estado.valor,
      data: [
        mensagem({ id: "m1" }),
        mensagem({
          id: "m2",
          delivery_status: "failed",
          send_error: "SMTP 550 caixa cheia",
          campaign_recipients: { email: "bruno@exemplo.com", full_name: "Bruno Lima" },
        }),
      ],
    };
    render(<CampaignMessagesDrawer campaign={campanha} onClose={() => {}} />);

    fireEvent.click(screen.getByText("Falhas"));

    expect(screen.queryByText("Ana Souza")).toBeNull();
    expect(screen.getByText("Bruno Lima")).toBeTruthy();
  });
});