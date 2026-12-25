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
const comFalha = (msg: string): Falha => ({
  isError: true,
  error: new Error(msg),
});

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
    trash: vi.fn(async () => {
      if (estado.lixeira.isError)
        return { data: [], error: estado.lixeira.error };
      return { data: [], error: null };
    }),
    restore: vi.fn(),
    hardDelete: vi.fn(),
  },
  ensureSameOrg: vi.fn(),
  getActiveOrgId: () => "org-1",
}));

const falso = (chave: keyof typeof estado) => ({
  data: [],
  isLoading: false,
  isError: estado[chave].isError,
  error: estado[chave].error,
  refetch,
});

vi.mock("@/hooks/useApiKeys", async (orig) => ({
  ...(await orig<Record<string, unknown>>()),
  useApiKeys: () => ({
    ...falso("chaves"),
    createKey: { mutateAsync: vi.fn() },
    revokeKey: { mutate: vi.fn() },
    deleteKey: { mutate: vi.fn() },
  }),
  useQuotaDaApi: () => ({ ...falso("chaves"), data: null }),
  useApiKeyRateUsage: () => ({ data: {} }),
}));

vi.mock("@/hooks/useWebhooks", async (orig) => ({
  ...(await orig<Record<string, unknown>>()),
  useWebhooks: () => ({
    ...falso("webhooks"),
    createWebhook: { mutate: vi.fn() },
    updateWebhook: { mutate: vi.fn() },
    deleteWebhook: { mutate: vi.fn() },
  }),
  useWebhookHealth: () => ({ data: {} }),
  useWebhookDeliveries: () => ({ data: [], replay: { mutate: vi.fn() } }),
}));

vi.mock("@/hooks/useSalesGoals", async (orig) => ({
  ...(await orig<Record<string, unknown>>()),
  useSalesGoals: () => falso("metas"),
  useCreateGoal: () => ({ mutate: vi.fn(), isPending: false }),
  useUpdateGoal: () => ({ mutate: vi.fn() }),
  useDeleteGoal: () => ({ mutate: vi.fn() }),
}));

vi.mock("@/hooks/useLeaderboard", async (orig) => ({
  ...(await orig<Record<string, unknown>>()),
  useLeaderboard: () => falso("ranking"),
}));

vi.mock("@/hooks/useSatisfaction", async (orig) => ({
  ...(await orig<Record<string, unknown>>()),
  useSurveys: () => falso("satisfacao"),
  useCreateSurvey: () => ({ mutate: vi.fn(), isPending: false }),
  useToggleSurvey: () => ({ mutate: vi.fn() }),
  useDeleteSurvey: () => ({ mutate: vi.fn() }),
  useCreateSurveyInvite: () => ({ mutate: vi.fn() }),
}));

vi.mock("@/hooks/useOAuthSandboxSnapshots", async (orig) => ({
  ...(await orig<Record<string, unknown>>()),
  useOAuthSandboxSnapshots: () => falso("snapshots"),
  useSaveOAuthSnapshot: () => ({ mutate: vi.fn() }),
  useDeleteOAuthSnapshot: () => ({ mutate: vi.fn() }),
}));

vi.mock("@/contexts/active-org-context", () => ({
  useActiveOrganization: () => ({
    activeOrgId: "org-1",
    organization: { nome: "Org" },
  }),
}));
vi.mock("@/hooks/useOrganizations", () => ({
  useOrgMembers: () => ({ data: [] }),
}));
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
const { OAuthSnapshotsPanel } =
  await import("../integrations/OAuthSnapshotsPanel");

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

  it("lixeira: o aviso oferece tentar de novo", async () => {
    state_falhar("lixeira", "timeout");
    render(<RecycleBinView />, { wrapper: envolver() });

    expect(await screen.findByText("Tentar novamente")).toBeInTheDocument();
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
