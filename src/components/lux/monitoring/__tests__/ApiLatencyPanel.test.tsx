import type { ReactNode } from "react";
import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiLatencyPanel } from "../ApiLatencyPanel";

const rpc = vi.hoisted(() => vi.fn());
vi.mock("@/integrations/supabase/client", () => ({ supabase: { rpc } }));
vi.mock("@/contexts/active-org-context", () => ({
  useActiveOrganization: () => ({ activeOrgId: "org-1" }),
}));

const ponto = (requests: number) => ({
  bucket: "2026-12-26T10:00:00Z",
  requests,
  errors: 0,
  error_rate: 0,
  p50_ms: 100,
  p95_ms: 200,
});

/** Banco simulado: sem `_incluir_internos` só vêm clientes; com ele vem tudo. */
function banco(clientes: number, teste: number) {
  rpc.mockImplementation(
    (nome: string, args: { _incluir_internos?: boolean }) => {
      const total = args._incluir_internos ? clientes + teste : clientes;
      const linhas = total === 0 ? [] : [ponto(total)];
      return Promise.resolve({
        data:
          nome === "api_latency_trend"
            ? linhas
            : linhas.map((p) => ({ ...p, path: "/me" })),
        error: null,
      });
    },
  );
}

function renderPainel() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(<ApiLatencyPanel />, {
    wrapper: ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    ),
  });
}

const totalDeClientes = () =>
  screen.getByText("Requisições de clientes").nextElementSibling?.textContent;

describe("ApiLatencyPanel: clientes separados do teste automático", () => {
  beforeEach(() => {
    rpc.mockReset();
  });

  it("hora sem uso real mostra 0 requisições de clientes e o teste à parte", async () => {
    banco(0, 32);
    renderPainel();
    expect(await screen.findByText("Teste automático: 32")).toBeInTheDocument();
    expect(totalDeClientes()).toBe("0");
    expect(
      screen.getByText("Nenhuma requisição de cliente nesta janela."),
    ).toBeInTheDocument();
    expect(screen.queryByText("0.00%")).not.toBeInTheDocument();
  });

  it("com cliente, o total não inclui o teste", async () => {
    banco(5, 32);
    renderPainel();
    expect(await screen.findByText("Teste automático: 32")).toBeInTheDocument();
    expect(totalDeClientes()).toBe("5");
  });

  it("a consulta de clientes não manda o parâmetro (vale antes da migration)", async () => {
    rpc.mockImplementation(
      (nome: string, args: { _incluir_internos?: boolean }) =>
        Promise.resolve(
          args._incluir_internos
            ? {
                data: null,
                error: {
                  code: "PGRST202",
                  message: "Could not find the function",
                },
              }
            : {
                data: nome === "api_latency_trend" ? [ponto(7)] : [],
                error: null,
              },
        ),
    );
    renderPainel();
    await screen.findByText("Nenhuma requisição de cliente nesta janela.");
    expect(screen.queryByText(/Teste automático/)).not.toBeInTheDocument();
    const semParametro = rpc.mock.calls.filter(
      ([, args]) => !("_incluir_internos" in args),
    );
    expect(semParametro.map(([nome]) => nome).sort()).toEqual([
      "api_latency_stats",
      "api_latency_trend",
    ]);
  });
});
