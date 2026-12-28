import type { ReactNode } from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ConfirmProvider } from "@/hooks/useConfirm";
import { TeamsSection } from "@/components/lux/organizations/TeamsSection";

/**
 * A-094 — ação destrutiva pergunta antes.
 *
 * Revogar/excluir chave de API e encerrar sessão disparavam a mutação direto no
 * `onClick`. Aqui cada botão é clicado duas vezes: cancelando (nada acontece) e
 * confirmando (a mutação roda).
 */

const revokeKey = vi.hoisted(() => vi.fn());
const deleteKey = vi.hoisted(() => vi.fn());
const revokeSession = vi.hoisted(() => vi.fn());
const revokeOthers = vi.hoisted(() => vi.fn());

vi.mock("@/hooks/useApiKeys", () => ({
  useApiKeys: () => ({
    data: [
      {
        id: "k1",
        name: "Chave do Bitrix",
        prefix: "lux_abc1234",
        scopes: ["read"],
        active: true,
        created_at: "2026-12-01T00:00:00Z",
        last_used_at: null,
      },
    ],
    createKey: { mutateAsync: vi.fn(), isPending: false },
    revokeKey: { mutate: revokeKey, isPending: false },
    deleteKey: { mutate: deleteKey, isPending: false },
  }),
  useApiKeyRateUsage: () => ({ data: new Map() }),
  useQuotaDaApi: () => ({ data: undefined }),
}));

vi.mock("@/hooks/useActiveSessions", () => ({
  useActiveSessions: () => ({
    sessions: [
      {
        id: "s1",
        created_at: "2026-12-01T00:00:00Z",
        updated_at: "2026-12-16T00:00:00Z",
        user_agent: "Mozilla/5.0",
        ip: "1.2.3.4",
        is_current: false,
      },
    ],
    isLoading: false,
    error: null,
    revokeSession,
    revokeOthers,
    isSaving: false,
  }),
  describeUserAgent: () => "Chrome no Windows",
}));

// E091 (A-094) — os cinco pontos que ainda disparavam a exclusao num clique.
const excluirRelatorio = vi.hoisted(() => vi.fn());
const excluirPesquisa = vi.hoisted(() => vi.fn());
const expurgarFila = vi.hoisted(() => vi.fn());
const excluirModelo = vi.hoisted(() => vi.fn());
const excluirTimeMock = vi.fn();

vi.mock("@/integrations/supabase/withOrg", () => {
  const encadeavel = (dados: unknown[]) => {
    const p = Promise.resolve({ data: dados, error: null }) as Promise<unknown> & Record<string, unknown>;
    p.order = () => p;
    p.is = () => p;
    p.eq = () => p;
    p.select = () => p;
    return p;
  };
  return {
    db: {
      from: (tabela: string) => ({
        select: () => encadeavel(tabela === "teams" ? [{ id: "time-1", name: "Comercial" }] : []),
        update: () => ({ eq: () => ({ select: excluirTimeMock }) }),
        insert: vi.fn(),
        delete: () => ({ eq: vi.fn() }),
      }),
    },
  };
});

vi.mock("@/contexts/auth-context", () => ({ useAuth: () => ({ user: { id: "u1" } }) }));
vi.mock("@/hooks/use-toast", () => ({ useToast: () => ({ toast: vi.fn() }), toast: vi.fn() }));

vi.mock("@/hooks/useScheduledReports", () => ({
  useScheduledReports: () => ({
    data: [{ id: "r1", name: "Vendas do mês", metric: "deals_won", frequency: "weekly",
      day_of_week: 1, day_of_month: null, hour_utc: 9, recipients: ["a@b.com"],
      active: true, last_sent_at: null, created_at: "2026-12-01T00:00:00Z" }],
    isLoading: false, error: null, refetch: vi.fn(), runs: [],
    create: { mutate: vi.fn(), isPending: false },
    update: { mutate: vi.fn(), isPending: false },
    toggleActive: { mutate: vi.fn(), isPending: false },
    remove: { mutate: excluirRelatorio, isPending: false },
    sendNow: { mutate: vi.fn(), isPending: false, variables: undefined },
  }),
}));

vi.mock("@/hooks/useSatisfaction", () => ({
  KIND_LABEL: { nps: "NPS", csat: "CSAT", ces: "CES" },
  useSurveys: () => ({
    data: [{ survey_id: "p1", organization_id: "o1", name: "Pós-venda", kind: "nps",
      scale_max: 10, responses: 0, avg_score: null, promoters: 0, passives: 0,
      detractors: 0, pending: 0, active: true, score_index: null }],
    isLoading: false, isError: false, refetch: vi.fn(),
  }),
  useCreateSurvey: () => ({ mutate: vi.fn(), isPending: false }),
  useCreateSurveyInvite: () => ({ mutate: vi.fn(), isPending: false }),
  useDeleteSurvey: () => ({ mutate: excluirPesquisa, isPending: false }),
  useToggleSurvey: () => ({ mutate: vi.fn(), isPending: false }),
}));

vi.mock("@/contexts/auth-context", () => ({
  useAuth: () => ({ user: { id: "u1" } }),
}));

vi.mock("@/hooks/use-toast", () => ({
  useToast: () => ({ toast: vi.fn() }),
}));

vi.mock("@/hooks/useScrapeQueue", () => ({
  useScrapeQueue: () => ({ data: [], isLoading: false, isError: false, refetch: vi.fn() }),
  useDeadLetterQueue: () => ({
    data: [{ id: "d1", scrape_job_id: "j1", source: "gmaps", payload: null,
      last_error: "falhou", attempts: 3, replayed_at: null, failed_at: "2026-12-01T00:00:00Z" }],
    isError: false, refetch: vi.fn(),
  }),
  useReplayDeadLetter: () => ({ mutate: vi.fn(), isPending: false }),
  useReplayDeadLetterBatch: () => ({ mutate: vi.fn(), isPending: false }),
  usePurgeDeadLetter: () => ({ mutate: expurgarFila, isPending: false }),
}));

vi.mock("@/hooks/useScrapeQueueJobs", () => ({
  useScrapeQueueJobs: () => ({ byId: new Map(), isLoading: false, isError: false }),
}));

vi.mock("@/hooks/useEmailTemplates", () => ({
  TEMPLATE_CATEGORIES: ["geral"],
  TEMPLATE_VARIABLES: [],
  useEmailTemplates: () => ({
    data: [{ id: "t1", organization_id: "o1", user_id: "u1", name: "Boas-vindas",
      description: null, category: "geral", subject: "Oi", body: "Texto",
      sequence: null, variables: [], tags: [], usage_count: 0, last_used_at: null,
      version: 1, created_at: "2026-12-01T00:00:00Z", updated_at: "2026-12-01T00:00:00Z" }],
    isLoading: false, isError: false, refetch: vi.fn(),
  }),
  useEmailTemplateStats: () => ({ data: undefined }),
  useDeleteEmailTemplate: () => ({ mutate: excluirModelo, isPending: false }),
  useDuplicateEmailTemplate: () => ({ mutate: vi.fn(), isPending: false }),
  useSaveEmailTemplate: () => ({ mutate: vi.fn(), mutateAsync: vi.fn(), isPending: false }),
}));

const { ApiKeysPanel } = await import("../integrations/ApiKeysPanel");
const { ActiveSessionsPanel } = await import("../settings/ActiveSessionsPanel");
const { ScheduledReportsTab } = await import("../analytics/ScheduledReportsTab");
const { SatisfactionTab } = await import("../analytics/SatisfactionTab");
const { ScrapeQueuePanel } = await import("../monitoring/ScrapeQueuePanel");
const { EmailTemplatesTab } = await import("../campaigns/EmailTemplatesTab");

const renderizar = (ui: ReactNode) => {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <ConfirmProvider>{ui}</ConfirmProvider>
    </QueryClientProvider>,
  );
};

beforeEach(() => {
  revokeKey.mockReset();
  deleteKey.mockReset();
  revokeSession.mockReset();
  revokeOthers.mockReset();
});

describe("confirmação em ação destrutiva (A-094)", () => {
  it("revogar chave: cancelar não revoga, confirmar revoga", async () => {
    renderizar(<ApiKeysPanel />);

    fireEvent.click(screen.getByRole("button", { name: /Revogar a chave Chave do Bitrix/i }));
    fireEvent.click(await screen.findByRole("button", { name: "Cancelar" }));
    expect(revokeKey).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: /Revogar a chave Chave do Bitrix/i }));
    fireEvent.click(await screen.findByRole("button", { name: "Revogar chave" }));
    await waitFor(() => expect(revokeKey).toHaveBeenCalledWith("k1"));
  });

  it("excluir chave: pergunta antes e nomeia a chave", async () => {
    renderizar(<ApiKeysPanel />);

    fireEvent.click(screen.getByRole("button", { name: /Excluir a chave Chave do Bitrix/i }));
    expect(await screen.findByText(/A chave "Chave do Bitrix" some da lista/)).toBeInTheDocument();
    expect(deleteKey).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Excluir chave" }));
    await waitFor(() => expect(deleteKey).toHaveBeenCalledWith("k1"));
  });

  it("encerrar sessão: cancelar mantém a sessão viva", async () => {
    renderizar(<ActiveSessionsPanel />);

    fireEvent.click(screen.getByRole("button", { name: /Encerrar$/i }));
    fireEvent.click(await screen.findByRole("button", { name: "Cancelar" }));
    expect(revokeSession).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: /Encerrar$/i }));
    fireEvent.click(await screen.findByRole("button", { name: "Encerrar sessão" }));
    await waitFor(() => expect(revokeSession).toHaveBeenCalledWith("s1"));
  });

  it("sair dos outros dispositivos também pergunta", async () => {
    renderizar(<ActiveSessionsPanel />);

    fireEvent.click(screen.getByRole("button", { name: /Sair dos outros dispositivos/i }));
    expect(await screen.findByText(/Todas as outras sessões caem/)).toBeInTheDocument();
    expect(revokeOthers).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Encerrar sessões" }));
    await waitFor(() => expect(revokeOthers).toHaveBeenCalled());
  });

  // E091 — os cinco pontos que faltavam (A-094).
  it("excluir relatório agendado pergunta antes", async () => {
    renderizar(<ScheduledReportsTab />);
    fireEvent.click(await screen.findByRole("button", { name: "Excluir relatório" }));
    expect(await screen.findByText(/Vendas do mês" para de acontecer/)).toBeInTheDocument();
    expect(excluirRelatorio).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Excluir relatório" }));
    await waitFor(() => expect(excluirRelatorio).toHaveBeenCalledWith("r1"));
  });

  it("remover pesquisa de satisfação pergunta antes", async () => {
    renderizar(<SatisfactionTab />);
    fireEvent.click(await screen.findByRole("button", { name: /Remover$/ }));
    expect(await screen.findByText(/respostas já recebidas deixam de aparecer/)).toBeInTheDocument();
    expect(excluirPesquisa).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Remover pesquisa" }));
    await waitFor(() => expect(excluirPesquisa).toHaveBeenCalledWith("p1"));
  });

  it("expurgar a fila pergunta antes", async () => {
    renderizar(<ScrapeQueuePanel />);
    fireEvent.click(await screen.findByRole("button", { name: /Expurgar agora/ }));
    expect(await screen.findByText(/Todo item com erro nesta fila é apagado/)).toBeInTheDocument();
    expect(expurgarFila).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Expurgar fila" }));
    await waitFor(() => expect(expurgarFila).toHaveBeenCalled());
  });

  it("excluir modelo de e-mail pergunta antes", async () => {
    renderizar(<EmailTemplatesTab />);
    fireEvent.click(await screen.findByRole("button", { name: /Remover$/ }));
    expect(await screen.findByText(/Boas-vindas" some da lista de modelos/)).toBeInTheDocument();
    expect(excluirModelo).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Excluir modelo" }));
    await waitFor(() => expect(excluirModelo).toHaveBeenCalledWith("t1"));
  });

  it("excluir time pergunta antes e nomeia o time", async () => {
    renderizar(<TeamsSection orgId="o1" membros={[]} canManage />);
    fireEvent.click(await screen.findByRole("button", { name: "Excluir time" }));
    expect(await screen.findByText(/Excluir o time "Comercial"/)).toBeInTheDocument();
    expect(excluirTimeMock).not.toHaveBeenCalled();
    fireEvent.click(await screen.findByRole("button", { name: "Excluir time" }));
    await waitFor(() => expect(excluirTimeMock).toHaveBeenCalled());
  });
});
