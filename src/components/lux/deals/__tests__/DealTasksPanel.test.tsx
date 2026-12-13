import { describe, expect, it, vi, beforeEach } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { DealTasksPanel } from "../DealTasksPanel";

const estado = vi.hoisted(() => ({
  tarefas: [] as Array<Record<string, unknown>>,
  baixarIcs: vi.fn(),
}));

vi.mock("@/lib/ical", () => ({ baixarIcs: estado.baixarIcs }));

vi.mock("@/hooks/useDeals", () => ({
  useDealTasks: () => ({
    data: estado.tarefas,
    createTask: { mutateAsync: vi.fn(), isPending: false },
    toggleTask: { mutate: vi.fn() },
    deleteTask: { mutate: vi.fn() },
    snoozeTask: { mutate: vi.fn() },
  }),
}));

vi.mock("@/hooks/useOrganizations", () => ({ useOrgMembers: () => ({ data: [] }) }));
vi.mock("@/contexts/active-org-context", () => ({
  useActiveOrganization: () => ({ activeOrgId: "org-1" }),
}));
vi.mock("@/contexts/auth-context", () => ({ useAuth: () => ({ user: { id: "user-1" } }) }));
vi.mock("@/hooks/confirm-context", () => ({ useConfirm: () => vi.fn().mockResolvedValue(false) }));

const tarefaBase = {
  id: "task-1",
  title: "Ligar para o cliente",
  description: "Confirmar proposta",
  due_at: "2026-12-13T11:30:00.000Z",
  remind_at: null,
  completed: false,
  recurrence: "none",
  assigned_to: null,
  snoozed_until: null,
};

beforeEach(() => {
  estado.baixarIcs.mockClear();
  estado.tarefas = [];
});

describe("DealTasksPanel", () => {
  it("oferece adicionar ao calendario a tarefa com vencimento", () => {
    estado.tarefas = [tarefaBase];
    render(<DealTasksPanel dealId="deal-1" />);

    fireEvent.click(screen.getByLabelText("Adicionar ao calendário: Ligar para o cliente"));

    expect(estado.baixarIcs).toHaveBeenCalledTimes(1);
    expect(estado.baixarIcs.mock.calls[0][0]).toMatchObject({
      uid: "deal-task-task-1",
      titulo: "Ligar para o cliente",
      descricao: "Confirmar proposta",
      alarmeMinutosAntes: null,
    });
  });

  it("nao oferece calendario para tarefa concluida", () => {
    estado.tarefas = [{ ...tarefaBase, completed: true }];
    render(<DealTasksPanel dealId="deal-1" />);

    expect(screen.queryByLabelText("Adicionar ao calendário: Ligar para o cliente")).toBeNull();
  });

  it("nao oferece calendario para tarefa sem vencimento", () => {
    estado.tarefas = [{ ...tarefaBase, due_at: null }];
    render(<DealTasksPanel dealId="deal-1" />);

    expect(screen.queryByLabelText("Adicionar ao calendário: Ligar para o cliente")).toBeNull();
  });

  it("converte o lembrete em alarme antes do vencimento", () => {
    estado.tarefas = [{ ...tarefaBase, remind_at: "2026-12-13T10:30:00.000Z" }];
    render(<DealTasksPanel dealId="deal-1" />);

    fireEvent.click(screen.getByLabelText("Adicionar ao calendário: Ligar para o cliente"));

    expect(estado.baixarIcs.mock.calls[0][0]).toMatchObject({ alarmeMinutosAntes: 60 });
  });
});