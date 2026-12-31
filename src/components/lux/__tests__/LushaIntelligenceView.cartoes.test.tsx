import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { LushaIntelligenceView } from "../LushaIntelligenceView";

// E109/E110: a tela usa o cartão, o histórico e os avisos das peças separadas.
// Elas ficaram um tempo prontas e desligadas; estes testes clicam na tela real.

const linha = (id: string, domain: string, status: string, extra = {}) => ({
  id,
  domain,
  linkedin_url: null,
  status,
  decision_makers_count: 3,
  error_message: null,
  duration_ms: 2000,
  created_at: "2026-12-30T10:00:00Z",
  updated_at: "2026-12-30T10:00:02Z",
  ...extra,
});
const historico = [
  linha("h1", "natura.com.br", "done", {
    linkedin_url: "linkedin.com/company/natura",
  }),
  linha("h2", "ambev.com.br", "failed", { error_message: "Tempo esgotado" }),
];
const baixar = vi.hoisted(() => vi.fn());
vi.mock("@/lib/exportCSV", () => ({ downloadCSV: baixar }));

const apagadas = vi.hoisted(() => [] as string[]);

vi.mock("@/integrations/supabase/client", () => {
  // Qualquer encadeamento do cliente responde vazio; o histórico tem duas linhas.
  const consulta = (tabela: string): unknown => {
    const alvo: unknown = new Proxy(() => {}, {
      get: (_, prop) => {
        if (prop === "then")
          return (ok: (r: unknown) => unknown) =>
            ok({
              data: tabela === "lusha_dm_search_history" ? historico : [],
              error: null,
            });
        return (arg: unknown, valor: unknown) => {
          if (prop === "eq" && arg === "id") apagadas.push(String(valor));
          return alvo;
        };
      },
    });
    return alvo;
  };
  const canal = { on: () => canal, subscribe: () => canal };
  return {
    supabase: {
      from: consulta,
      rpc: () => consulta("rpc"),
      channel: () => canal,
      removeChannel: vi.fn(),
      functions: { invoke: () => new Promise(() => {}) },
      auth: {
        getUser: async () => ({ data: { user: { id: "user-1" } } }),
        getSession: async () => ({
          data: { session: { access_token: "jwt" } },
        }),
      },
    },
  };
});

vi.mock("@/contexts/active-org-context", () => ({
  useActiveOrganization: () => ({ activeOrgId: "org-1" }),
}));

const abrir = async () => {
  const fetchFalso = vi.fn((..._args: unknown[]) => new Promise(() => {}));
  vi.stubGlobal("fetch", fetchFalso);
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter>
        <LushaIntelligenceView />
      </MemoryRouter>
    </QueryClientProvider>,
  );
  await screen.findByText("natura.com.br", { selector: "span" });
  return fetchFalso;
};
const campoDominio = () =>
  screen.getByPlaceholderText("Ex: natura.com.br") as HTMLInputElement;

describe("LushaIntelligenceView: cartão do histórico", () => {
  beforeEach(() => {
    localStorage.clear();
    apagadas.length = 0;
    baixar.mockClear();
  });

  it("filtra a lista, exporta só o filtrado e limpa os filtros", async () => {
    await abrir();
    fireEvent.change(screen.getByLabelText("Filtrar por status"), {
      target: { value: "failed" },
    });
    expect(
      screen.queryByText("natura.com.br", { selector: "span" }),
    ).toBeNull();
    expect(screen.getByText("Tempo esgotado")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "CSV" }));
    expect(baixar.mock.calls[0][0]).toHaveLength(1);

    fireEvent.click(screen.getByRole("button", { name: "Limpar filtros" }));
    expect(
      screen.getByText("natura.com.br", { selector: "span" }),
    ).toBeInTheDocument();
  });

  it("Retomar preenche os campos e Reprocessar dispara a busca", async () => {
    const fetchFalso = await abrir();
    fireEvent.click(screen.getAllByRole("button", { name: "Retomar" })[0]);
    expect(campoDominio().value).toBe("natura.com.br");
    expect(
      screen.getByDisplayValue("linkedin.com/company/natura"),
    ).toBeInTheDocument();

    fireEvent.click(screen.getAllByRole("button", { name: "Reprocessar" })[1]);
    await waitFor(() => expect(fetchFalso).toHaveBeenCalled());
    const [, pedido] = fetchFalso.mock.calls[0] as [string, { body: string }];
    expect(JSON.parse(pedido.body).domains).toEqual(["ambev.com.br"]);
    expect(campoDominio().value).toBe("ambev.com.br");
  });

  it("excluir pede confirmação e apaga só aquela linha", async () => {
    await abrir();
    fireEvent.click(
      screen.getAllByRole("button", {
        name: "Excluir esta entrada do histórico",
      })[1],
    );
    expect(apagadas).toEqual([]);
    fireEvent.click(screen.getByRole("button", { name: "Remover" }));
    await waitFor(() => expect(apagadas).toEqual(["h2"]));
  });

  it("abre as preferências de aviso", async () => {
    await abrir();
    fireEvent.click(screen.getByRole("button", { name: "Notificações" }));
    expect(
      await screen.findByText("Preferências de notificações"),
    ).toBeInTheDocument();
  });
});
