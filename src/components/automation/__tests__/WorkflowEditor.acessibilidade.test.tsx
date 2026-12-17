import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { WorkflowEditor } from "../WorkflowEditor";

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: vi.fn(() => ({ select: vi.fn(() => ({ data: [], error: null })) })),
  },
}));

const passos = [
  { id: "s1", type: "filter" as const, label: "Filtrar por ICP", config: {} },
  { id: "s2", type: "filter" as const, label: "Segundo passo", config: {} },
];

describe("WorkflowEditor — nome dos botões só com ícone (A-092)", () => {
  it("cada botão de passo tem nome lido por leitor de tela", () => {
    render(<WorkflowEditor initialSteps={passos} onSave={vi.fn()} />);

    expect(screen.getByLabelText("Abrir ajustes do passo 1")).toBeTruthy();
    expect(screen.getByLabelText("Mover o passo 1 para cima")).toBeTruthy();
    expect(screen.getByLabelText("Mover o passo 1 para baixo")).toBeTruthy();
    expect(screen.getByLabelText("Remover o passo 1")).toBeTruthy();
    expect(screen.getByLabelText("Remover o passo 2")).toBeTruthy();
  });

  it("o botão de ajustes informa se está aberto", () => {
    render(<WorkflowEditor initialSteps={passos} onSave={vi.fn()} />);

    const botao = screen.getByLabelText("Abrir ajustes do passo 1");
    expect(botao.getAttribute("aria-expanded")).toBe("false");

    fireEvent.click(botao);

    expect(
      screen
        .getByLabelText("Fechar ajustes do passo 1")
        .getAttribute("aria-expanded"),
    ).toBe("true");
  });
});
