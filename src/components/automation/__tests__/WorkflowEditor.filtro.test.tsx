import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { WorkflowEditor } from "../WorkflowEditor";

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: vi.fn(() => ({ select: vi.fn(() => ({ data: [], error: null })) })),
  },
}));

function abrirConfigDoPasso(rotulo: string) {
  const linha = screen
    .getByDisplayValue(rotulo)
    .closest("div.rounded-md") as HTMLElement;
  fireEvent.click(linha.querySelector("button") as HTMLElement);
}

describe("WorkflowEditor — configuracao do passo de filtro", () => {
  it("mostra campo, operador e valor para o passo filter", () => {
    render(
      <WorkflowEditor
        initialSteps={[
          { id: "s1", type: "filter", label: "Filtrar por ICP", config: {} },
        ]}
        onSave={vi.fn()}
      />,
    );

    abrirConfigDoPasso("Filtrar por ICP");

    expect(screen.getByText("Campo")).toBeTruthy();
    expect(screen.getByText("Operador")).toBeTruthy();
    expect(screen.getByText("Valor")).toBeTruthy();
    expect(screen.getByText("IPC Score")).toBeTruthy();
  });

  it("guarda no passo filter o valor digitado", () => {
    const onSave = vi.fn();
    render(
      <WorkflowEditor
        initialSteps={[
          { id: "s1", type: "filter", label: "Selecionar frios", config: {} },
        ]}
        onSave={onSave}
      />,
    );

    abrirConfigDoPasso("Selecionar frios");
    const campoValor = screen.getAllByRole("textbox")[1] as HTMLInputElement;
    fireEvent.change(campoValor, { target: { value: "70" } });
    fireEvent.click(screen.getByRole("button", { name: /salvar workflow/i }));

    expect(onSave).toHaveBeenCalledTimes(1);
    const passos = onSave.mock.calls[0][0] as {
      type: string;
      config: Record<string, unknown>;
    }[];
    expect(passos[0].config).toMatchObject({ value: "70" });
  });
});
