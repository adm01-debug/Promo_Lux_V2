import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { WorkflowEditor } from "../WorkflowEditor";
import { reordenaPassos } from "../reordenaPassos";

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: vi.fn(() => ({ select: vi.fn(() => ({ data: [], error: null })) })),
  },
}));

const passos = [
  { id: "s1", type: "filter" as const, label: "Primeiro", config: {} },
  { id: "s2", type: "filter" as const, label: "Segundo", config: {} },
  { id: "s3", type: "filter" as const, label: "Terceiro", config: {} },
];

const ordemNoEditor = () =>
  Array.from(document.querySelectorAll("[data-passo-id]")).map((el) =>
    el.getAttribute("data-passo-id"),
  );

const salvar = async () => {
  fireEvent.click(screen.getByRole("button", { name: /salvar/i }));
};

describe("WorkflowEditor — reordenar passos (E102)", () => {
  it("mostra alça de arraste para cada passo quando editável", () => {
    render(<WorkflowEditor initialSteps={passos} onSave={vi.fn()} />);
    expect(screen.getByLabelText("Mover o passo 1")).toBeTruthy();
    expect(screen.getByLabelText("Mover o passo 3")).toBeTruthy();
  });

  it("não mostra alça em modo somente leitura", () => {
    render(<WorkflowEditor initialSteps={passos} readOnly onSave={vi.fn()} />);
    expect(screen.queryByLabelText("Mover o passo 1")).toBeNull();
  });

  it("os botões subir e descer continuam mudando a ordem salva", async () => {
    const onSave = vi.fn();
    render(<WorkflowEditor initialSteps={passos} onSave={onSave} />);

    fireEvent.click(screen.getByLabelText("Mover o passo 3 para cima"));
    expect(ordemNoEditor()).toEqual(["s1", "s3", "s2"]);

    await salvar();
    expect(onSave.mock.calls[0][0].map((p: { id: string }) => p.id)).toEqual(["s1", "s3", "s2"]);
  });

  it("reordenar pelo id de origem e destino devolve a nova ordem", () => {
    const r = reordenaPassos(passos, "s3", "s1");
    expect(r.map((p) => p.id)).toEqual(["s3", "s1", "s2"]);
  });

  it("id desconhecido ou igual nao mexe na ordem", () => {
    expect(reordenaPassos(passos, "s1", "s1")).toBe(passos);
    expect(reordenaPassos(passos, "nao-existe", "s1")).toBe(passos);
    expect(reordenaPassos(passos, "s1", "nao-existe")).toBe(passos);
  });
});
