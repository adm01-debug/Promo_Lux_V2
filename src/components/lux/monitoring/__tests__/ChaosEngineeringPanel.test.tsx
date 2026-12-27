import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";

/**
 * O switch do chaos ficava desabilitado para sempre: a linha global de
 * `chaos_scrape_enabled` nunca foi semeada por migration e o painel só sabia
 * fazer UPDATE por id. Estes testes provam que ele liga mesmo sem linha.
 */
const banco = vi.hoisted(() => ({
  flag: null as { id: string; is_enabled: boolean; updated_at: string } | null,
  upsert: vi.fn(
    async (
      _linha: Record<string, unknown>,
      _opcoes: Record<string, unknown>,
    ) => ({
      error: null,
    }),
  ),
}));

vi.mock("@/integrations/supabase/client", () => {
  const leitura = (tabela: string) => ({
    select: () => ({
      eq: () => ({
        is: () => ({
          maybeSingle: async () => ({ data: banco.flag, error: null }),
        }),
        order: () => ({ limit: async () => ({ data: [], error: null }) }),
      }),
    }),
    upsert: (
      linha: Record<string, unknown>,
      opcoes: Record<string, unknown>,
    ) =>
      tabela === "feature_flags"
        ? banco.upsert(linha, opcoes)
        : Promise.resolve({ error: null }),
  });
  return { supabase: { from: (tabela: string) => leitura(tabela) } };
});

vi.mock("@/hooks/use-toast", () => ({
  useToast: () => ({ toast: () => {} }),
  ToastProvider: ({ children }: { children: ReactNode }) => children,
}));

// E093: o painel pergunta antes de ligar/desligar; o teste responde "sim"
// e executa a ação, como o ConfirmProvider faz.
vi.mock("@/hooks/useConfirmarAcao", () => ({
  useConfirmarAcao: () => async (_pedido: unknown, acao: () => unknown) => {
    await acao();
    return true;
  },
}));

vi.mock("@/hooks/usePermissions", () => ({
  useCan: () => true,
  usePermissions: () => ({
    role: "admin",
    isOwner: true,
    isAdmin: true,
    isSDR: false,
    isViewer: false,
    can: () => true,
  }),
}));

import { ChaosEngineeringPanel } from "../ChaosEngineeringPanel";

const renderizar = () => {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <ChaosEngineeringPanel />
    </QueryClientProvider>,
  );
};

beforeEach(() => {
  banco.flag = null;
  banco.upsert = vi.fn(
    async (
      _linha: Record<string, unknown>,
      _opcoes: Record<string, unknown>,
    ) => ({ error: null }),
  );
});

describe("ChaosEngineeringPanel — switch sem linha de flag no banco", () => {
  it("deixa o switch acionável mesmo quando a flag ainda não existe", async () => {
    renderizar();
    const chave = await screen.findByLabelText("chaos_scrape_enabled");
    expect((chave as HTMLButtonElement).disabled).toBe(false);
  });

  it("cria a linha global da flag no primeiro acionamento", async () => {
    renderizar();
    fireEvent.click(await screen.findByLabelText("chaos_scrape_enabled"));
    await waitFor(() => expect(banco.upsert).toHaveBeenCalledTimes(1));
    const [linha, opcoes] = banco.upsert.mock.calls[0];
    expect(linha.flag_key).toBe("chaos_scrape_enabled");
    expect(linha.is_enabled).toBe(true);
    expect(linha.organization_id).toBeNull();
    expect(opcoes.onConflict).toBe("flag_key");
  });

  it("desliga a flag que já existe ligada", async () => {
    banco.flag = {
      id: "flag-1",
      is_enabled: true,
      updated_at: "2026-12-17T00:00:00Z",
    };
    renderizar();
    await waitFor(() => expect(screen.getByText(/🔴 ATIVO/)).toBeTruthy());
    fireEvent.click(screen.getByLabelText("chaos_scrape_enabled"));
    await waitFor(() => expect(banco.upsert).toHaveBeenCalledTimes(1));
    expect(banco.upsert.mock.calls[0][0].is_enabled).toBe(false);
  });
});
