import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import type { DealStage } from "@/hooks/useDeals";

const createStage = vi.fn().mockResolvedValue({});
const updateStage = vi.fn().mockResolvedValue({});

const base = (over: Partial<DealStage>): DealStage => ({
  id: "s1", name: "Etapa", color: "#fff", position: 0, probability: 0, type: "open", ...over,
} as DealStage);

let stages: DealStage[] = [];

vi.mock("@/hooks/useDeals", () => ({
  useDealStages: () => ({ data: stages, createStage: { mutateAsync: createStage, mutate: vi.fn() }, updateStage: { mutateAsync: updateStage, mutate: vi.fn() }, deleteStage: { mutate: vi.fn() } }),
}));
vi.mock("@/hooks/confirm-context", () => ({ useConfirm: () => vi.fn().mockResolvedValue(false) }));

import { StagesManagerDialog } from "../StagesManagerDialog";
import { trocaDePosicao } from "../trocaDePosicao";

beforeEach(() => { createStage.mockClear(); updateStage.mockClear(); });

describe("trocaDePosicao", () => {
  it("troca as posições de duas etapas vizinhas", () => {
    stages = [base({ id: "a", position: 0 }), base({ id: "b", position: 1 })];
    expect(trocaDePosicao(stages, "a", 1)).toEqual([
      { id: "a", position: 1 },
      { id: "b", position: 0 },
    ]);
  });

  it("não move a primeira para cima nem a última para baixo", () => {
    stages = [base({ id: "a", position: 0 }), base({ id: "b", position: 1 })];
    expect(trocaDePosicao(stages, "a", -1)).toEqual([]);
    expect(trocaDePosicao(stages, "b", 1)).toEqual([]);
  });

  it("ignora id inexistente", () => {
    stages = [base({ id: "a", position: 0 })];
    expect(trocaDePosicao(stages, "zzz", 1)).toEqual([]);
  });
});

describe("StagesManagerDialog", () => {
  it("cria a etapa com o tipo escolhido e sem position fixa", async () => {
    stages = [base({ id: "s1", name: "Prospecção" })];
    render(<StagesManagerDialog open onOpenChange={() => {}} />);

    fireEvent.change(screen.getByPlaceholderText("Novo estágio"), { target: { value: "Fechado" } });
    fireEvent.click(screen.getByRole("button", { name: /Adicionar/ }));
    await new Promise((r) => setTimeout(r, 0));

    expect(createStage).toHaveBeenCalledWith(expect.objectContaining({ name: "Fechado", type: "open" }));
    expect(createStage.mock.calls[0][0]).not.toHaveProperty("position");
  });

  it("grava a nova ordem ao descer uma etapa", async () => {
    stages = [
      base({ id: "a", name: "Um", position: 0 }),
      base({ id: "b", name: "Dois", position: 1 }),
    ];
    render(<StagesManagerDialog open onOpenChange={() => {}} />);

    fireEvent.click(screen.getByLabelText("Mover estágio Um para baixo"));
    await new Promise((r) => setTimeout(r, 0));

    expect(updateStage).toHaveBeenCalledWith({ id: "a", position: 1 });
    expect(updateStage).toHaveBeenCalledWith({ id: "b", position: 0 });
  });
});
