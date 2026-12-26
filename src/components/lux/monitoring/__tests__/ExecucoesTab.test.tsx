import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";

const estado = vi.hoisted(() => ({
  jobs: [] as Array<Record<string, unknown>>,
  erro: null as unknown,
  carga: false,
}));

vi.mock("@/integrations/supabase/withOrg", () => ({
  db: {},
  getActiveOrgId: () => "org-1",
}));
vi.mock("@/contexts/auth-context", () => ({ useAuth: () => ({ user: { id: "u1" } }) }));
vi.mock("@/hooks/use-toast", () => ({ useToast: () => ({ toast: vi.fn() }) }));
vi.mock("@/hooks/confirm-context", () => ({ useConfirm: () => vi.fn(async () => true) }));
vi.mock("@/hooks/useRealtimeScrapeJobs", () => ({ useRealtimeScrapeJobs: vi.fn() }));
vi.mock("@tanstack/react-query", () => ({
  useQuery: () => ({ data: estado.erro ? undefined : { data: estado.jobs, count: estado.jobs.length }, isLoading: estado.carga, error: estado.erro, refetch: vi.fn() }),
}));
vi.mock("@/components/lux/monitoring/JobDetailsSheet", () => ({ JobDetailsSheet: () => <div data-testid="detalhes" /> }));
vi.mock("@/components/lux/monitoring/PainelComEstado", () => ({
  PainelComEstado: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));
vi.mock("@/hooks/usePermissions", () => ({ useCan: () => true }));

import { ExecucoesTab } from "../ExecucoesTab";

beforeEach(() => { estado.jobs = []; estado.erro = null; estado.carga = false; });

describe("ExecucoesTab — aba Execuções extraída de Monitoring (E112/A-111)", () => {
  it("mostra a busca e os filtros da aba", () => {
    render(<ExecucoesTab />);
    expect(screen.getByPlaceholderText("Buscar execuções...")).toBeTruthy();
    expect(screen.getByText("Exportar")).toBeTruthy();
    expect(screen.getByText("Sincronizar")).toBeTruthy();
  });

  it("lista um job com o número da execução", () => {
    estado.jobs = [{ id: "j1", name: "lojas sp", status: "completed", results_count: 12, error_message: null, external_id: null, created_at: new Date().toISOString() }];
    render(<ExecucoesTab />);
    expect(screen.getByText(/lojas sp/)).toBeTruthy();
  });
});
