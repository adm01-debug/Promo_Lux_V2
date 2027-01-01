import type { ReactNode } from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ConfirmProvider } from "@/hooks/useConfirm";

/**
 * A-095 — o feed mostrava só os 50 sinais mais recentes e nada dizia sobre o
 * resto: sinal mais antigo simplesmente não existia para quem olhava a tela.
 */

const estado = vi.hoisted(() => ({
  total: 120,
  limites: [] as number[],
  empresa: null as string | null,
  forca: "medium",
}));

const sinal = (i: number) => ({
  id: `s${i}`,
  user_id: "u1",
  company_id: null,
  company_name: estado.empresa ?? `Empresa ${i}`,
  type: "website_visit",
  signal: `Visitou a página ${i}`,
  strength: estado.forca,
  details: null,
  metadata: null,
  created_at: "2026-12-16T10:00:00.000Z",
});

function cadeia() {
  let limite = 0;
  const alvo = () => undefined;
  const proxy: unknown = new Proxy(alvo, {
    get(_t, prop) {
      if (prop === "limit") {
        return (n: number) => {
          limite = n;
          estado.limites.push(n);
          return proxy;
        };
      }
      if (prop === "then") {
        return (resolve: (v: unknown) => void) => {
          const linhas = Array.from(
            { length: Math.min(limite || estado.total, estado.total) },
            (_, i) => sinal(i),
          );
          return Promise.resolve({ data: linhas, error: null, count: estado.total }).then(resolve);
        };
      }
      return () => proxy;
    },
    apply() {
      return proxy;
    },
  });
  return proxy;
}

vi.mock("@/hooks/use-toast", () => ({
  toast: vi.fn(),
  useToast: () => ({ toast: vi.fn(), dismiss: vi.fn(), toasts: [] }),
}));
vi.mock("@/contexts/demo-context", () => ({ useDemo: () => ({ isDemoMode: false }) }));
vi.mock("@/contexts/auth-context", () => ({ useAuth: () => ({ user: { id: "u1" }, loading: false }) }));
vi.mock("@/contexts/active-org-context", () => ({
  useActiveOrganization: () => ({ activeOrgId: "org-1", activeOrg: null, setActive: vi.fn() }),
}));
vi.mock("@/integrations/supabase/withOrg", () => ({
  db: { from: () => cadeia() },
  ensureSameOrg: () => true,
  getActiveOrgId: () => "org-1",
  setActiveOrgId: vi.fn(),
}));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: { from: () => cadeia(), functions: { invoke: vi.fn() } },
}));
vi.mock("@/lib/api/workflows", () => ({ workflowApi: { emitirEvento: vi.fn() } }));
vi.mock("framer-motion", async () => {
  const { mockFramerMotion } = await import("@/test/mockFramerMotion");
  return mockFramerMotion();
});

const { IntentSignalsView, PAGINA_DE_SINAIS } = await import("../IntentSignalsView");

const renderizar = (ui: ReactNode) => {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <ConfirmProvider>{ui}</ConfirmProvider>
    </QueryClientProvider>,
  );
};

beforeEach(() => {
  estado.total = 120;
  estado.limites = [];
  estado.empresa = null;
  estado.forca = "medium";
});

describe("feed de sinais de intenção (A-095)", () => {
  it("diz quantos sinais existem de verdade e oferece carregar o resto", async () => {
    renderizar(<IntentSignalsView />);

    expect(await screen.findByText(/120 sinais registrados/)).toBeInTheDocument();
    expect(estado.limites[0]).toBe(PAGINA_DE_SINAIS);

    const botao = await screen.findByRole("button", { name: /Carregar mais 50 de 70/i });
    fireEvent.click(botao);

    await waitFor(() => expect(estado.limites).toContain(PAGINA_DE_SINAIS * 2));
    await screen.findByRole("button", { name: /Carregar mais 20 de 20/i });
  });

  it("com tudo na tela, nao oferece carregar mais", async () => {
    estado.total = 10;
    renderizar(<IntentSignalsView />);

    expect(await screen.findByText(/10 sinais registrados/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Carregar mais/i })).not.toBeInTheDocument();
  });
});

describe("textos da lista de sinais", () => {
  it("descreve o grupo por extenso, sem símbolo corrompido", async () => {
    estado.total = 2;
    estado.empresa = "Acme";
    estado.forca = "high";
    renderizar(<IntentSignalsView />);

    const grupo = await screen.findByRole("button", { name: /Acme/ });
    expect(grupo).toHaveTextContent("2 sinais · 2 fortes · mais recente");
    expect(grupo).not.toHaveTextContent("?");
    expect(screen.getAllByText("Alta")).toHaveLength(3);
    expect(screen.getByText("1 empresa com sinal. Clique para abrir e editar cada sinal")).toBeInTheDocument();
  });
});
