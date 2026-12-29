import { describe, expect, it, vi, beforeEach } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";

/**
 * G02-Q1 / E091 — o "Desfazer" do aviso de exclusão recoloca a tarefa.
 *
 * Aqui o hook roda de verdade: o banco é um dublê que guarda o que foi lido,
 * apagado e reinserido. O que se prova é o caminho completo — apagar, clicar
 * em "Desfazer" no aviso e a tarefa voltar com os mesmos dados.
 */

const banco = vi.hoisted(() => ({
  linhas: [] as Array<Record<string, unknown>>,
  apagados: [] as string[],
  inseridos: [] as Array<Record<string, unknown>>,
  erroDeInsert: null as Error | null,
}));

const avisos = vi.hoisted(() => ({
  success: vi.fn(),
  error: vi.fn(),
}));

vi.mock("sonner", () => ({
  toast: { success: avisos.success, error: avisos.error },
}));

const tabela = (nome: string) => {
  const construtor: Record<string, unknown> = {};
  const devolver = (dados: unknown) =>
    Promise.resolve({ data: dados, error: null });
  const encadeavel = () => {
    Object.assign(construtor, {
      select: () => construtor,
      eq: () => construtor,
      order: () => construtor,
      maybeSingle: () => devolver(banco.linhas[0] ?? null),
      delete: () => construtor,
      insert: (linha: Record<string, unknown>) => {
        banco.inseridos.push(linha);
        return construtor;
      },
      then: (ok: (v: unknown) => unknown) =>
        Promise.resolve(
          banco.erroDeInsert
            ? { data: null, error: banco.erroDeInsert }
            : { data: null, error: null },
        ).then(ok),
    });
    return construtor;
  };
  void nome;
  return encadeavel();
};

vi.mock("@/integrations/supabase/withOrg", () => ({
  db: { from: (nome: string) => tabela(nome) },
}));
vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));
vi.mock("@/contexts/auth-context", () => ({
  useAuth: () => ({ user: { id: "user-1" } }),
}));
vi.mock("@/contexts/active-org-context", () => ({
  useActiveOrganization: () => ({ activeOrgId: "org-1" }),
}));
vi.mock("@/contexts/demo-context", () => ({
  useDemo: () => ({ isDemoMode: false }),
}));
vi.mock("@/lib/api/workflows", () => ({ workflowApi: {} }));

const { useDealTasks } = await import("../useDeals");

const envolver = ({ children }: { children: ReactNode }) => {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
};

describe("useDealTasks — desfazer", () => {
  beforeEach(() => {
    banco.linhas = [];
    banco.inseridos = [];
    banco.erroDeInsert = null;
    avisos.success.mockClear();
    avisos.error.mockClear();
  });

  it("avisa com Desfazer e reinsere a tarefa quando a pessoa desfaz", async () => {
    banco.linhas = [
      {
        id: "task-1",
        deal_id: "deal-1",
        title: "Ligar",
        priority: "high",
        completed: true,
        completed_at: "x",
      },
    ];
    const { result } = renderHook(() => useDealTasks("deal-1"), {
      wrapper: envolver,
    });

    await act(async () => {
      await result.current.deleteTask.mutateAsync("task-1");
    });

    await waitFor(() => expect(avisos.success).toHaveBeenCalled());
    // O toast recebido tem o botao "Desfazer" e o nome da tarefa na descricao.
    type AvisoComDesfazer = {
      description?: string;
      action?: { label?: string; onClick?: () => void | Promise<void> };
    };
    const [, opcoes] = avisos.success.mock.calls[0] as [
      string,
      AvisoComDesfazer,
    ];
    expect(opcoes.description).toBe("Ligar");
    expect(opcoes.action?.label).toBe("Desfazer");

    act(() => {
      void opcoes.action?.onClick?.();
    });
    await waitFor(() => expect(banco.inseridos).toHaveLength(1));

    expect(banco.inseridos).toHaveLength(1);
    expect(banco.inseridos[0]).toMatchObject({
      deal_id: "deal-1",
      title: "Ligar",
      priority: "high",
      completed: true,
      completed_at: "x",
    });
    expect(banco.inseridos[0]).not.toHaveProperty("id");
    await waitFor(() => {
      const restauros = avisos.success.mock.calls.filter(
        ([mensagem]) => mensagem === "Tarefa restaurada",
      );
      expect(restauros).toHaveLength(1);
    });
  });

  it("falha do banco ao restaurar não some em silêncio", async () => {
    banco.linhas = [
      { id: "task-1", deal_id: "deal-1", title: "Ligar", priority: "medium" },
    ];
    const { result } = renderHook(() => useDealTasks("deal-1"), {
      wrapper: envolver,
    });

    await act(async () => {
      await result.current.deleteTask.mutateAsync("task-1");
    });
    // O toast recebido tem o botao "Desfazer" e o nome da tarefa na descricao.
    type AvisoComDesfazer = {
      description?: string;
      action?: { label?: string; onClick?: () => void | Promise<void> };
    };
    const [, opcoes] = avisos.success.mock.calls[0] as [
      string,
      AvisoComDesfazer,
    ];

    banco.erroDeInsert = new Error("permission denied for table deal_tasks");
    await act(async () => {
      await opcoes.action?.onClick?.();
    });

    await waitFor(() => expect(avisos.error).toHaveBeenCalledTimes(1));
    expect(avisos.error.mock.calls[0][0]).toBe("Não foi possível desfazer");
    expect(avisos.error.mock.calls[0][1]).toHaveProperty("description");
  });
});
