import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";

/**
 * G02-Q1 — tarefa do negócio removida oferece Desfazer.
 *
 * Antes o aviso só dizia "Tarefa removida". Agora ele carrega a ação Desfazer,
 * que recria a tarefa com os mesmos campos (título, prazo, prioridade,
 * responsável e recorrência).
 */

const estado = vi.hoisted(() => ({
  excluir: vi.fn().mockResolvedValue({ error: null }),
  inserir: vi.fn().mockResolvedValue({ error: null }),
  sucesso: vi.fn(),
  erro: vi.fn(),
}));

vi.mock("@/lib/aviso", () => ({ toast: { success: estado.sucesso, error: estado.erro } }));
vi.mock("@/contexts/auth-context", () => ({ useAuth: () => ({ user: { id: "u1" } }) }));
vi.mock("@/contexts/active-org-context", () => ({ useActiveOrganization: () => ({ activeOrgId: "o1" }) }));
vi.mock("@/contexts/demo-context", () => ({ useDemo: () => ({ isDemoMode: false }) }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { functions: { invoke: vi.fn() } } }));

const TAREFA = {
  id: "t1",
  deal_id: "d1",
  title: "Ligar para o cliente",
  description: "Confirmar proposta",
  due_at: "2026-12-20T11:00:00.000Z",
  remind_at: null,
  completed: false,
  completed_at: null,
  priority: "high",
  created_at: "2026-12-01T00:00:00Z",
  assigned_to: "u9",
  recurrence: "weekly",
  snoozed_until: null,
};

vi.mock("@/integrations/supabase/withOrg", () => {
  const resposta = (dados: unknown[]) => {
    const p = Promise.resolve({ data: dados, error: null }) as Promise<unknown> & Record<string, unknown>;
    p.order = () => p;
    p.eq = () => p;
    return p;
  };
  return {
    db: {
      from: (tabela: string) => {
        if (tabela !== "deal_tasks") throw new Error("tabela inesperada: " + tabela);
        return {
          select: () => resposta([TAREFA]),
          delete: () => ({ eq: estado.excluir }),
          insert: estado.inserir,
        };
      },
    },
  };
});

const { useDealTasks } = await import("../useDeals");

const montar = () => {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return ({ children }: { children: ReactNode }) =>
    <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
};

describe("useDealTasks — desfazer a exclusão (G02-Q1)", () => {
  beforeEach(() => {
    estado.excluir.mockClear();
    estado.inserir.mockClear();
    estado.sucesso.mockClear();
  });

  it("recria a tarefa com os mesmos campos ao desfazer", async () => {
    const { result } = renderHook(() => useDealTasks("d1"), { wrapper: montar() });
    await waitFor(() => expect(result.current.data).toHaveLength(1));

    result.current.deleteTask.mutate("t1");
    await waitFor(() => expect(estado.sucesso).toHaveBeenCalled());

    const aviso = estado.sucesso.mock.calls.find((c) => c[0] === "Tarefa removida");
    expect(aviso).toBeTruthy();
    expect(aviso![1].action.label).toBe("Desfazer");

    aviso![1].action.onClick();
    await waitFor(() => expect(estado.inserir).toHaveBeenCalledTimes(1));

    expect(estado.inserir.mock.calls[0][0]).toMatchObject({
      deal_id: "d1",
      title: "Ligar para o cliente",
      description: "Confirmar proposta",
      due_at: TAREFA.due_at,
      priority: "high",
      assigned_to: "u9",
      recurrence: "weekly",
    });
  });

  it("sem a tarefa em memoria o aviso continua simples, sem desfazer", async () => {
    const { result } = renderHook(() => useDealTasks("d1"), { wrapper: montar() });
    await waitFor(() => expect(result.current.data).toHaveLength(1));

    result.current.deleteTask.mutate("nao-existe");
    await waitFor(() => expect(estado.sucesso).toHaveBeenCalledWith("Tarefa removida"));
    expect(estado.excluir).toHaveBeenCalled();
  });
});
