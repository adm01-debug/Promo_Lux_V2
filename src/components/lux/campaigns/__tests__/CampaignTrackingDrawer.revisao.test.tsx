// E065 (Q03-061): a tela de tracking mostra os envios presos em revisão e
// resolve cada um — "Reenviar" libera a reserva e "Dar como enviado" confirma,
// sempre pela ação `resolver-revisao` da campanha. Nenhum botão envia e-mail.
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

const estado = vi.hoisted(() => ({
  convidados: [] as string[],
  invalidadas: [] as unknown[],
  invoke: vi.fn(async (_nome: string, _opcoes?: unknown) => ({
    data: { ok: true } as unknown,
    error: null,
  })),
}));
const { convidados, invalidadas, invoke } = estado;

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: () => cadeia(),
    rpc: async () => ({ data: [], error: null }),
    functions: { invoke: estado.invoke },
  },
}));
vi.mock("@/integrations/supabase/withOrg", () => ({
  db: { from: () => cadeia() },
}));
vi.mock("@/hooks/use-toast", () => ({
  toast: (t: unknown) => estado.convidados.push(JSON.stringify(t)),
}));

function cadeia() {
  const alvo: Record<string, unknown> = {};
  const proxy: unknown = new Proxy(alvo, {
    get(_t, prop) {
      if (prop === "then") {
        return (ok: (v: unknown) => unknown) =>
          ok({ data: [REVISAO], error: null, count: 1 });
      }
      if (prop === "maybeSingle") {
        return () => Promise.resolve({ data: null, error: null });
      }
      return () => proxy;
    },
  });
  return proxy;
}

const REVISAO = {
  id: "msg-preso-1",
  recipient_id: "rec-1",
  step_index: 0,
  sending_started_at: "2026-01-01T10:00:00.000Z",
  send_error: "[reaper] envio preso",
  campaign_recipients: { email: "cliente@empresa.com", full_name: "Fulano" },
};

import { CampaignTrackingDrawer } from "../CampaignTrackingDrawer";

function renderDrawer() {
  const cliente = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const invalidar = cliente.invalidateQueries.bind(cliente);
  cliente.invalidateQueries = ((
    ...args: Parameters<typeof estado.invalidadas.push>
  ) => {
    estado.invalidadas.push(args);
    return invalidar(...(args as []));
  }) as typeof cliente.invalidateQueries;
  return render(
    <QueryClientProvider client={cliente}>
      <CampaignTrackingDrawer
        campaignId="c1"
        campaignName="Q4"
        open
        onOpenChange={() => {}}
      />
    </QueryClientProvider>,
  );
}

describe("CampaignTrackingDrawer — revisão de envio preso (E065)", () => {
  beforeEach(() => {
    invoke.mockClear();
    convidados.length = 0;
    invalidadas.length = 0;
  });

  it("mostra os botões de reenviar e dar como enviado", async () => {
    renderDrawer();
    expect(await screen.findByText("Reenviar")).toBeTruthy();
    expect(screen.getByText("Dar como enviado")).toBeTruthy();
  });

  it("Reenviar chama a campanha com a ação certa, sem abrir caminho de envio", async () => {
    renderDrawer();
    await userEvent.click(await screen.findByText("Reenviar"));
    await waitFor(() => expect(invoke).toHaveBeenCalledTimes(1));
    expect(invoke).toHaveBeenCalledWith("campaign-dispatch", {
      body: {
        action: "resolver-revisao",
        message_id: "msg-preso-1",
        acao: "reenviar",
      },
    });
    expect(invalidadas.length).toBeGreaterThan(0);
    expect(convidados.join(" ")).toContain("Liberado para reenvio");
  });

  it("Dar como enviado confirma a etapa", async () => {
    renderDrawer();
    await userEvent.click(await screen.findByText("Dar como enviado"));
    await waitFor(() => expect(invoke).toHaveBeenCalledTimes(1));
    expect(invoke).toHaveBeenCalledWith("campaign-dispatch", {
      body: {
        action: "resolver-revisao",
        message_id: "msg-preso-1",
        acao: "marcar_enviado",
      },
    });
    expect(convidados.join(" ")).toContain("Marcado como enviado");
  });

  it("falha da função vira aviso de erro, nunca sucesso silencioso", async () => {
    invoke.mockResolvedValueOnce({
      data: { ok: false, error: "conflito_de_estado" },
      error: null,
    });
    renderDrawer();
    await userEvent.click(await screen.findByText("Reenviar"));
    await waitFor(() =>
      expect(convidados.join(" ")).toContain(
        "Não foi possível resolver a revisão",
      ),
    );
  });
});
