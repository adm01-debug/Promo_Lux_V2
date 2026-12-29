import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  render,
  screen,
  fireEvent,
  act,
  waitFor,
} from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { CommandPalette } from "../CommandPalette";
import { acaoDeAtalhoPendente, limparAcaoDeAtalho } from "@/lib/acaoDeAtalho";

// cmdk usa ResizeObserver, que o jsdom não tem.
class ObservadorFalso {
  observe() {}
  unobserve() {}
  disconnect() {}
}
(globalThis as unknown as { ResizeObserver: unknown }).ResizeObserver =
  ObservadorFalso;

const filtros: string[] = [];

const tabela = (linhas: unknown[]) => {
  const cadeia = {
    select: () => cadeia,
    or: (f: string) => {
      filtros.push(f);
      return cadeia;
    },
    order: () => cadeia,
    limit: () => Promise.resolve({ data: linhas, error: null }),
  };
  return cadeia;
};

vi.mock("@/integrations/supabase/withOrg", () => ({
  db: {
    from: (t: string) =>
      tabela(
        t === "companies"
          ? [
              {
                id: "emp-9",
                name: "Acme Nota Baixa",
                sector: "Indústria",
                location: "Belém, PA",
                ipc_score: 7,
              },
            ]
          : t === "stakeholders"
            ? [
                {
                  id: "stk-4",
                  full_name: "Zoraide Lima",
                  role: "Compras",
                  email: "zoraide@acme.com",
                },
              ]
            : t === "workflows"
              ? [
                  {
                    id: "wf-2",
                    name: "Funil Varejo",
                    description: "Raspa e enriquece",
                  },
                ]
              : [],
      ),
  },
}));

vi.mock("@/contexts/active-org-context", () => ({
  useActiveOrganization: () => ({
    activeOrgId: "org-1",
    activeOrg: null,
    setActive: vi.fn(),
  }),
}));

vi.mock("@/hooks/usePermissions", () => ({
  usePermissions: () => ({ can: () => true }),
}));

const renderPaleta = (onNavigate = vi.fn()) => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(
    <QueryClientProvider client={client}>
      <CommandPalette onNavigate={onNavigate} />
    </QueryClientProvider>,
  );
  return onNavigate;
};

beforeEach(() => {
  filtros.length = 0;
  limparAcaoDeAtalho();
  vi.useFakeTimers({ shouldAdvanceTime: true });
});
afterEach(() => {
  vi.useRealTimers();
  limparAcaoDeAtalho();
});

describe("CommandPalette — busca no servidor (A-090)", () => {
  it("abre com o texto do cabeçalho e manda o termo ao servidor", async () => {
    renderPaleta();

    await act(async () => {
      window.dispatchEvent(
        new CustomEvent("lux:abrir-paleta", { detail: { texto: "acme" } }),
      );
    });
    await act(async () => {
      vi.advanceTimersByTime(300);
    });

    await waitFor(() =>
      expect(filtros.some((f) => f.includes('name.ilike."%acme%"'))).toBe(true),
    );
    expect(screen.getByDisplayValue("acme")).toBeInTheDocument();
  });

  it("escolher a empresa pede a abertura dela, não só a troca de tela", async () => {
    const onNavigate = renderPaleta();

    await act(async () => {
      window.dispatchEvent(
        new CustomEvent("lux:abrir-paleta", { detail: { texto: "acme" } }),
      );
    });
    await act(async () => {
      vi.advanceTimersByTime(300);
    });

    const item = await screen.findByText("Acme Nota Baixa");
    await act(async () => {
      fireEvent.click(item);
    });

    expect(onNavigate).toHaveBeenCalledWith("companies");
    expect(acaoDeAtalhoPendente()).toEqual({
      view: "companies",
      acao: "abrir",
      dados: { id: "emp-9" },
    });
  });

  it("ações rápidas pedem o formulário da tela de destino", async () => {
    const onNavigate = renderPaleta();

    await act(async () => {
      window.dispatchEvent(
        new CustomEvent("lux:abrir-paleta", { detail: { texto: "" } }),
      );
    });

    const acao = await screen.findByText("Criar Workflow");
    await act(async () => {
      fireEvent.click(acao);
    });

    expect(onNavigate).toHaveBeenCalledWith("workflows");
    expect(acaoDeAtalhoPendente()).toEqual({ view: "workflows", acao: "novo" });
  });

  it("escolher um stakeholder pede a abertura dele, não só a troca de tela", async () => {
    const onNavigate = renderPaleta();

    await act(async () => {
      window.dispatchEvent(
        new CustomEvent("lux:abrir-paleta", { detail: { texto: "zoraide" } }),
      );
    });
    await act(async () => {
      vi.advanceTimersByTime(300);
    });

    const item = await screen.findByText("Zoraide Lima");
    await act(async () => {
      fireEvent.click(item);
    });

    expect(onNavigate).toHaveBeenCalledWith("stakeholders");
    expect(acaoDeAtalhoPendente()).toEqual({
      view: "stakeholders",
      acao: "abrir",
      dados: { id: "stk-4" },
    });
  });

  it("escolher um workflow pede a abertura do cartão, não só a troca de tela", async () => {
    const onNavigate = renderPaleta();

    await act(async () => {
      window.dispatchEvent(
        new CustomEvent("lux:abrir-paleta", { detail: { texto: "varejo" } }),
      );
    });
    await act(async () => {
      vi.advanceTimersByTime(300);
    });

    const item = await screen.findByText("Funil Varejo");
    await act(async () => {
      fireEvent.click(item);
    });

    expect(onNavigate).toHaveBeenCalledWith("workflows");
    expect(acaoDeAtalhoPendente()).toEqual({
      view: "workflows",
      acao: "abrir",
      dados: { id: "wf-2" },
    });
  });
});
