import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

/** Cadeia que aceita qualquer método do query builder e resolve vazio. */
const cadeiaVazia = () => {
  const alvo: Record<string, unknown> = {};
  const proxy: unknown = new Proxy(alvo, {
    get(_t, prop) {
      if (prop === "then") {
        return (resolver: (v: unknown) => unknown) =>
          resolver({ data: [], error: null });
      }
      return () => proxy;
    },
  });
  return proxy;
};

const passos = [
  {
    step_index: 0,
    enviados: 4,
    abertos: 2,
    clicados: 0,
    respondidos: 0,
    continuou: 2,
    open_rate: 50,
    click_rate: 0,
    reply_rate: 0,
    continue_rate: 50,
  },
  {
    step_index: 1,
    enviados: 2,
    abertos: 1,
    clicados: 1,
    respondidos: 1,
    continuou: 0,
    open_rate: 50,
    click_rate: 50,
    reply_rate: 50,
    continue_rate: 0,
  },
];

const rpcChamadas: Array<[string, unknown]> = [];

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: () => cadeiaVazia(),
    rpc: (nome: string, args: unknown) => {
      rpcChamadas.push([nome, args]);
      if (nome === "campaign_step_stats")
        return Promise.resolve({ data: passos, error: null });
      return Promise.resolve({ data: [], error: null });
    },
  },
}));

vi.mock("@/integrations/supabase/withOrg", () => ({
  db: { from: () => cadeiaVazia() },
}));

import { CampaignTrackingDrawer } from "../CampaignTrackingDrawer";

const renderDrawer = () =>
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <CampaignTrackingDrawer
        campaignId="c1"
        campaignName="Q4"
        open
        onOpenChange={() => {}}
      />
    </QueryClientProvider>,
  );

describe("CampaignTrackingDrawer — conversão por passo (A-097)", () => {
  it("mostra um cartão por passo com as taxas e quem seguiu adiante", async () => {
    const { baseElement } = renderDrawer();

    expect(
      await screen.findByText("Conversão por passo da sequência"),
    ).toBeTruthy();
    expect(await screen.findByText("Passo 1")).toBeTruthy();
    expect(screen.getByText("Passo 2")).toBeTruthy();
    const texto = baseElement.textContent ?? "";
    expect(texto).toContain("4 enviado(s)");
    expect(texto).toContain("2 seguiu para o passo 2");
    expect(screen.getByText("Abriu (2)")).toBeTruthy();
    expect(screen.getByText("Respondeu (1)")).toBeTruthy();
    expect(
      rpcChamadas.some(
        ([n, a]) =>
          n === "campaign_step_stats" &&
          (a as { _campaign_id: string })._campaign_id === "c1",
      ),
    ).toBe(true);
  });
});
