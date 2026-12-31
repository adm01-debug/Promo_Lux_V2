import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { useAtribuicao } from "./useAtribuicao";

const banco = vi.hoisted(() => ({
  tabelas: {} as Record<string, unknown[]>,
  lidas: [] as string[],
}));

vi.mock("@/integrations/supabase/client", () => {
  const from = (tabela: string): unknown => {
    banco.lidas.push(tabela);
    const alvo: unknown = new Proxy(() => {}, {
      get: (_, prop) =>
        prop === "then"
          ? (ok: (r: unknown) => unknown) =>
              ok({ data: banco.tabelas[tabela] ?? [], error: null })
          : () => alvo,
    });
    return alvo;
  };
  return { supabase: { from } };
});
vi.mock("@/integrations/supabase/withOrg", async () => {
  const { supabase } = await import("@/integrations/supabase/client");
  return { db: supabase };
});
vi.mock("@/contexts/demo-context", () => ({
  useDemo: () => ({ isDemoMode: false }),
}));
vi.mock("@/contexts/active-org-context", () => ({
  useActiveOrganization: () => ({ activeOrgId: "org-1" }),
}));

const rodar = async () => {
  const cliente = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const { result } = renderHook(() => useAtribuicao("ultimo"), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={cliente}>{children}</QueryClientProvider>
    ),
  });
  await waitFor(() => expect(result.current.isSuccess).toBe(true));
  return result.current.data!;
};

describe("useAtribuicao: receita por canal com dados reais (E104)", () => {
  beforeEach(() => {
    banco.lidas = [];
    banco.tabelas = {
      deal_stages: [{ id: "ganho" }],
      deals: [
        {
          id: "d1",
          company_id: "e1",
          value: 1000,
          closed_at: "2026-11-30T00:00:00Z",
        },
        {
          id: "d2",
          company_id: "e2",
          value: 500,
          closed_at: "2026-11-30T00:00:00Z",
        },
      ],
      campaigns: [{ id: "k1", name: "Natal" }],
      campaign_recipients: [
        {
          campaign_id: "k1",
          company_id: "e2",
          sent_at: "2026-11-05T00:00:00Z",
        },
      ],
      companies: [{ id: "e1", phone: "(11) 3333-4444" }],
      stakeholders: [{ company_id: "e1", phone: "(11) 91234-5678" }],
    };
  });

  it("conta a campanha e o WhatsApp enviado ao contato da empresa", async () => {
    banco.tabelas.message_logs = [
      {
        id: "m1",
        channel: "whatsapp",
        to_number: "+5511912345678",
        sent_at: "2026-11-20T00:00:00Z",
      },
    ];
    const { canais } = await rodar();
    expect(canais?.map((c) => [c.canal, c.receita])).toEqual([
      ["mensagem", 1000],
      ["campanha", 500],
    ]);
  });

  it("sem mensagem enviada nao busca telefone nenhum", async () => {
    const { canais } = await rodar();
    expect(canais?.map((c) => c.canal)).toEqual(["campanha"]);
    expect(banco.lidas).not.toContain("stakeholders");
  });
});
