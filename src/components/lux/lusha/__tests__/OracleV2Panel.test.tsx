import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";

/**
 * Prova que o Oracle v2 distingue "falha ao carregar os decisores" de "sessao sem
 * decisor". A leitura de lusha_contacts falha aqui, entao o painel precisa mostrar
 * o erro com botao de nova tentativa em vez da mensagem de lista vazia.
 */
const estado = vi.hoisted(() => {
  const erroFalso = { message: "falha simulada no banco" };
  const builder = new Proxy({} as Record<string, unknown>, {
    get(_t, prop) {
      if (prop === "then") {
        return (res: (v: unknown) => void) =>
          res({ data: null, error: erroFalso });
      }
      if (prop === "maybeSingle" || prop === "single") {
        return () => Promise.resolve({ data: null, error: erroFalso });
      }
      return () => builder;
    },
  });
  return { erroFalso, builder, fromCalls: 0 };
});

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: () => {
      estado.fromCalls += 1;
      return estado.builder;
    },
    functions: {
      invoke: () => Promise.resolve({ data: null, error: estado.erroFalso }),
    },
  },
}));

vi.mock("@/contexts/auth-context", () => ({
  useAuth: () => ({ user: { id: "user-teste" } }),
}));

vi.mock("@/contexts/active-org-context", () => ({
  useActiveOrganization: () => ({
    activeOrgId: "org-teste",
    activeOrg: { organization_id: "org-teste" },
    setActiveOrg: () => {},
  }),
}));

// A busca so precisa devolver um session_id para o painel montar a lista; o resto
// das mutations fica inerte porque o teste nao enriquece nem envia ao funil.
vi.mock("@/hooks/useOracleV2", () => {
  const inerte = {
    mutate: () => {},
    isPending: false,
    data: null,
    variables: undefined,
  };
  return {
    useOraclePreflight: () => ({ data: undefined, isLoading: false }),
    useOracleSearchDecisors: () => ({
      ...inerte,
      mutate: (
        _vars: unknown,
        opts?: { onSuccess?: (res: { session_id: string }) => void },
      ) => opts?.onSuccess?.({ session_id: "sessao-teste" }),
    }),
    useOracleEnrichContact: () => inerte,
    useOraclePushCrm: () => inerte,
    useCrmPull: () => inerte,
  };
});

import { OracleV2Panel } from "../OracleV2Panel";

let qc: QueryClient;
const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={qc}>{children}</QueryClientProvider>
);

beforeEach(() => {
  qc = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 } },
  });
  estado.fromCalls = 0;
});

function buscar() {
  render(<OracleV2Panel />, { wrapper });
  fireEvent.change(screen.getByLabelText("Empresa"), {
    target: { value: "Ambev" },
  });
  fireEvent.click(screen.getByText("Compras"));
  fireEvent.click(screen.getByRole("button", { name: /Buscar decisores/i }));
}

describe("OracleV2Panel: erro nao se confunde com vazio", () => {
  it("mostra erro de leitura e nao 'Nenhum decisor nesta sessão'", async () => {
    buscar();
    expect(await screen.findByText("Erro ao carregar")).toBeInTheDocument();
    expect(
      screen.getByText(/Falha ao carregar os decisores desta busca/),
    ).toBeInTheDocument();
    expect(
      screen.queryByText("Nenhum decisor nesta sessão"),
    ).not.toBeInTheDocument();
  });

  it("nova tentativa dispara outra leitura", async () => {
    buscar();
    await screen.findByText("Erro ao carregar");
    const antes = estado.fromCalls;
    fireEvent.click(screen.getByRole("button", { name: /Tentar novamente/i }));
    await vi.waitFor(() => expect(estado.fromCalls).toBeGreaterThan(antes));
  });
});
