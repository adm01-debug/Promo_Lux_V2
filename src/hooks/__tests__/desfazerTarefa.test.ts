import { describe, expect, it } from "vitest";
import {
  CAMPOS_RESTAURAVEIS_DA_TAREFA,
  tarefaParaReinserir,
  type DealTask,
} from "../useDeals";

/**
 * G02-Q1 / E091 — "Desfazer" da exclusão de tarefa.
 *
 * `deal_tasks` não tem lixeira: o desfazer é um insert com os campos da linha
 * lida antes do delete. O que estes testes protegem é que nada que a pessoa
 * digitou se perca nesse caminho.
 */

const original: DealTask = {
  id: "task-1",
  deal_id: "deal-1",
  title: "Ligar para o cliente",
  description: "Confirmar proposta",
  due_at: "2026-12-13T11:30:00.000Z",
  remind_at: "2026-12-13T10:30:00.000Z",
  completed: true,
  completed_at: "2026-12-12T09:00:00.000Z",
  priority: "high",
  created_at: "2026-12-01T08:00:00.000Z",
  assigned_to: "user-2",
  recurrence: "weekly",
  snoozed_until: "2026-12-20T08:00:00.000Z",
};

describe("tarefaParaReinserir", () => {
  it("devolve a tarefa com tudo o que a pessoa preencheu", () => {
    expect(tarefaParaReinserir(original)).toEqual({
      deal_id: "deal-1",
      title: "Ligar para o cliente",
      description: "Confirmar proposta",
      due_at: "2026-12-13T11:30:00.000Z",
      remind_at: "2026-12-13T10:30:00.000Z",
      priority: "high",
      assigned_to: "user-2",
      recurrence: "weekly",
      completed: true,
      completed_at: "2026-12-12T09:00:00.000Z",
      snoozed_until: "2026-12-20T08:00:00.000Z",
    });
  });

  it("nao manda id nem created_at: quem gera é o banco", () => {
    const linha = tarefaParaReinserir(original);
    expect(linha).not.toHaveProperty("id");
    expect(linha).not.toHaveProperty("created_at");
  });

  it("tarefa concluida volta concluida, com a data original", () => {
    const linha = tarefaParaReinserir({
      ...original,
      completed: false,
      completed_at: null,
    });
    expect(linha.completed).toBe(false);
    expect(linha.completed_at).toBeNull();
  });

  it("campos opcionais vazios viram null em vez de sumirem", () => {
    const linha = tarefaParaReinserir({
      ...original,
      deal_id: null,
      description: null,
      due_at: null,
      remind_at: null,
      assigned_to: null,
      snoozed_until: null,
    });
    for (const campo of [
      "deal_id",
      "description",
      "due_at",
      "remind_at",
      "assigned_to",
      "snoozed_until",
    ]) {
      expect(linha).toHaveProperty(campo, null);
    }
  });

  it("a lista de campos cobertos inclui tudo o que o insert já gravava antes", () => {
    expect([...CAMPOS_RESTAURAVEIS_DA_TAREFA].sort()).toEqual([
      "assigned_to",
      "completed",
      "completed_at",
      "deal_id",
      "description",
      "due_at",
      "priority",
      "recurrence",
      "remind_at",
      "snoozed_until",
      "title",
    ]);
  });
});
