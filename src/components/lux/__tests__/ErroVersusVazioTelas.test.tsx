import type { ReactNode } from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

/**
 * A-096 (etapa 46) ? a continua??o do guarda de "erro x vazio".
 *
 * Lixeira, Chaves de API, Webhooks, Metas, Ranking, Satisfa??o e Snapshots
 * liam s? `data` e `isLoading`. Quando a consulta falhava, a lista vinha
 * vazia e a tela afirmava que n?o h? nada ? escondendo a falha do operador.
 */

type Falha = { isError: boolean; error: Error | null };
const semFalha = (): Falha => ({ isError: false, error: null });
const comFalha = (msg: string): Falha => ({ isError: true, error: new Error(msg) });

const estado = vi.hoisted(() => ({
  lixeira: { isError: false, error: null as Error | null },
  chaves: { isError: false, error: null as Error | null },
  webhooks: { isError: false, error: null as Error | null },
  metas: { isError: false, error: null as Error | null },
  ranking: { isError: false, error: null as Error | null },
  satisfacao: { isError: false, error: null as Error | null },
  snapshots: { isError: false, error: null as Error | null },
}));

const refetch = vi.hoisted(() => vi.fn());

vi.mock("@/integrations/supabase/withOrg", () => ({
  db: {
    trash: vi.fn(async () => ({ data: [], error: null })),
    restore: vi.fn(),
    hardDelete: vi.fn(),
  },
  ensureSameOrg: vi.fn(),
  getActiveOrgId: () => "org-1",
}));

vi.mock("@/hooks/useApiKeys", () => ({
  useApiKeys: () => ({
    data: [],
    isLoading: false,
    isError: estado.chaves.isError,
    error: estado.chaves.error,
    refetch,
    createKey: { mutateAsync: vi.fn() },
    revokeKey: { mutate: vi.fn() },
    deleteKey: { mutate: vi.fn() },
  }),
  useQuotaDaApi: () => ({ data: null }),
  useApiKeyRateUsage: () => ({ data: {} }),
  LIMITE_REQUISICOES_POR_HORA: 1000,
  consumoEmAtencao: () => false,
}));

vi.mock("@/hooks/useWebhooks", () => ({
  useWebhooks: () => ({
    data: [],
    isLoading: false,
    isError: estado.webhooks.isError,
    error: estado.webhooks.error,
    refetch,
    createWebhook: { mutate: vi.fn() },
    updateWebhook: { mutate: vi.fn() },
    deleteWebhook: { mutate: vi.fn() },
  }),
  useWebhookHealth: () => ({ data: {} }),
  useWebhookDeliveries: () => ({ data: [], replay: { mutate: vi.fn() } }),
  resumirMotivo: () => "",
  WEBHOOK_EVENTS: [],
}));

vi.mock("@/hooks/useSalesGoals", () => ({
  useSalesGoals: () => ({
    data: [],
    isLoading: false,
    isError: estado.metas.isError,
    error: estado.metas.error,
    refetch,
  }),
}));

vi.mock("@/hooks/useLeaderboard", () => ({
  useLeaderboard: () => ({
    data: [],
    isLoading: false,
    isError: estado.ranking.isError,
    error: estado.ranking.error,
    refetch,
  }),
}));

vi.mock("@/hooks/useSatisfaction", () => ({
  useSurveys: () => ({
    data: [],
    isLoading: false,
    isError: estado.satisfacao.isError,
    error: estado.satisfacao.error,
    refetch,
  }),
  useCreateSurvey: () => ({ mutate: vi.fn(), isPending: false }),
  useToggleSurvey: () => ({ mutate: vi.fn() }),
}));

vi.mock("@/hooks/useOAuthSandboxSnapshots", () => ({
  useOAuthSandboxSnapshots: () => ({
    data: [],
    isLoading: false,
    isError: estado.snapshots.isError,
    error: estado.snapshots.error,
    refetch,
  }),
  useSaveOAuthSnapshot: () => ({ mutate: vi.fn() }),
  useDeleteOAuthSnapshot: () => ({ mutate: vi.fn() }),
}));

vi.mock("@/contexts/active-org-context", () => ({
  useActiveOrganization: () => ({ activeOrgId: "org-1", organization: { nome: "Org" } }),
}));
vi.mock("@/hooks/useOrganizations", () => ({ useOrgMembers: () => ({ data: [] }) }));
vi.mock("@/hooks/usePermissions", () => ({
  usePermissions: () => ({ isAdmin: true }),
  useCan: () => true,
}));
vi.mock("@/hooks/useConfirmarAcao", () => ({
  useConfirmarAcao: () => () => Promise.resolve(true),
}));

vi.mock("framer-motion", async () => {
  const { mockFramerMotion } = await import("@/test/mockFramerMotion");
  return mockFramerMotion();
});

const { RecycleBinView } = await import("../RecycleBinView");
const { ApiKeysPanel } = await import("../integrations/ApiKeysPanel");
const { WebhooksPanel } = await import("../integrations/WebhooksPanel");
const { GoalsTab } = await import("../analytics/GoalsTab");
const { LeaderboardTab } = await import("../analytics/LeaderboardTab");
const { SatisfactionTab } = await import("../analytics/SatisfactionTab");
const { OAuthSnapshotsPanel } = await import("../integrations/OAuthSnapshotsPanel");

const envolver = () => {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={qc}>{children}</QueryClientProvider>
  );
};

beforeEach(() => {
  refetch.mockReset();
  estado.lixeira = semFalha();
  estado.chaves = semFalha();
  estado.webhooks = semFalha();
  estado.metas = semFalha();
  estado.ranking = semFalha();
  estado.satisfacao = semFalha();
  estado.snapshots = semFalha();
});

describe("telas de lista mostram falha em vez de vazio (A-096 / etapa 46)", () => {
  it("lixeira: falha do banco aparece no lugar do spinner", async () => {
    state_falhar("lixeira", "lixeira fora do ar");
    render(<RecycleBinView />, { wrapper: envolver() });

    expect(await screen.findByText("lixeira fora do ar")).toBeInTheDocument();
    expect(screen.getByText("Erro ao carregar")).toBeInTheDocument();
  });

  it("lixeira: tentar de novo chama refetch", async () => {
    state_falhar("lixeira", "timeout");
    render(<RecycleBinView />, { wrapper: envolver() });

    (await screen.findByText("Tentar novamente")).click();
    expect(refetch).toHaveBeenCalled();
  });

  it("chaves de API: erro n?o deixa a tela como se n?o houvesse chave", () => {
    estado.chaves = comFalha("chaves indispon?veis");
    render(<ApiKeysPanel />, { wrapper: envolver() });

    expect(screen.getByText("chaves indispon?veis")).toBeInTheDocument();
  });

  it("webhooks: erro aparece antes do bot?o de criar", () => {
    estado.webhooks = comFalha("webhooks fora");
    render(<WebhooksPanel />, { wrapper: envolver() });

    expect(screen.getByText("webhooks fora")).toBeInTheDocument();
    expect(screen.queryByText("Novo webhook")).not.toBeInTheDocument();
  });

  it("metas: erro n?o vira quadro de cotas zerado", () => {
    estado.metas = comFalha("metas fora");
    render(<GoalsTab />, { wrapper: envolver() });

    expect(screen.getByText("metas fora")).toBeInTheDocument();
  });

  it("ranking: erro n?o vira p?dio vazio", () => {
    estado.ranking = comFalha("ranking fora");
    render(<LeaderboardTab />, { wrapper: envolver() });

    expect(screen.getByText("ranking fora")).toBeInTheDocument();
  });

  it("satisfa??o: erro n?o vira 'nenhuma pesquisa'", () => {
    estado.satisfacao = comFalha("pesquisas fora");
    render(<SatisfactionTab />, { wrapper: envolver() });

    expect(screen.getByText("pesquisas fora")).toBeInTheDocument();
  });

  it("snapshots: erro n?o vira lista vazia", () => {
    estado.snapshots = comFalha("snapshots fora");
    render(<OAuthSnapshotsPanel pending={null} />, { wrapper: envolver() });

    expect(screen.getByText("snapshots fora")).toBeInTheDocument();
  });

  it("snapshots: sem erro continua sem aviso de falha", () => {
    render(<OAuthSnapshotsPanel pending={null} />, { wrapper: envolver() });

    expect(screen.queryByText("Erro ao carregar")).not.toBeInTheDocument();
  });
});

function state_falhar(chave: keyof typeof estado, msg: string) {
  estado[chave] = comFalha(msg);
}
