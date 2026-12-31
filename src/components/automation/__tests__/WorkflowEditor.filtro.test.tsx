import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { WorkflowEditor } from "../WorkflowEditor";

vi.mock("@/hooks/useEmailTemplates", () => ({
  useEmailTemplates: () => ({ data: [] }),
  markEmailTemplateUsed: vi.fn(),
}));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: { from: vi.fn(() => ({ select: vi.fn(() => ({ data: [], error: null })) })) },
}));

function abrirConfigDoPasso(rotulo: string) {
  const linha = screen.getByDisplayValue(rotulo).closest("div.rounded-md") as HTMLElement;
  fireEvent.click(linha.querySelector("button") as HTMLElement);
}

describe("WorkflowEditor — configuracao do passo de filtro", () => {
  it("mostra campo, operador e valor para o passo filter", () => {
    render(
      <WorkflowEditor
        initialSteps={[{ id: "s1", type: "filter", label: "Filtrar por ICP", config: {} }]}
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
        initialSteps={[{ id: "s1", type: "filter", label: "Selecionar frios", config: {} }]}
        onSave={onSave}
      />,
    );

    abrirConfigDoPasso("Selecionar frios");
    const campoValor = screen.getAllByRole("textbox")[1] as HTMLInputElement;
    fireEvent.change(campoValor, { target: { value: "70" } });
    fireEvent.click(screen.getByRole("button", { name: /salvar workflow/i }));

    expect(onSave).toHaveBeenCalledTimes(1);
    const passos = onSave.mock.calls[0][0] as { type: string; config: Record<string, unknown> }[];
    expect(passos[0].config).toMatchObject({ value: "70" });
  });

  const salvar = (onSave: ReturnType<typeof vi.fn>) => {
    fireEvent.click(screen.getByRole("button", { name: /salvar workflow/i }));
    return (onSave.mock.calls[0][0] as { config: Record<string, unknown> }[])[0].config;
  };
  const escolher = async (rotulo: string, opcao: string) => {
    Element.prototype.scrollIntoView ??= () => {};
    fireEvent.keyDown(screen.getByRole("combobox", { name: rotulo }), { key: "Enter" });
    fireEvent.keyDown(await screen.findByRole("option", { name: opcao }), { key: "Enter" });
  };

  it("filtro por resposta troca operador e valor por uma escolha simples", async () => {
    const onSave = vi.fn();
    render(
      <WorkflowEditor
        initialSteps={[{ id: "s1", type: "filter", label: "Respostas", config: { field: "respondeu", operator: "eq", value: "false" } }]}
        onSave={onSave}
      />,
    );
    abrirConfigDoPasso("Respostas");
    expect(screen.queryByText("Operador")).toBeNull();
    await escolher("Seguir com", "Quem respondeu");
    expect(salvar(onSave)).toEqual({ field: "respondeu", operator: "eq", value: "true" });
  });

  it("passo de e-mail comeca so na primeira empresa e permite todas", async () => {
    const onSave = vi.fn();
    render(
      <WorkflowEditor
        initialSteps={[{ id: "s1", type: "email", label: "Escrever", config: { subject: "a", body: "b" } }]}
        onSave={onSave}
      />,
    );
    abrirConfigDoPasso("Escrever");
    expect(screen.getByRole("combobox", { name: "Enviar para" })).toHaveTextContent("Só a primeira empresa");
    await escolher("Enviar para", "Todas as empresas do fluxo com e-mail");
    expect(screen.getByText(/nos últimos 30 dias fica de fora/)).toBeTruthy();
    expect(salvar(onSave)).toMatchObject({ alcance: "todas" });
  });

  it("avisa que falta conta de e-mail so quando ha passo de e-mail", () => {
    const email = { id: "s1", type: "email" as const, label: "Escrever", config: {} };
    const espera = { id: "s2", type: "wait" as const, label: "Esperar", config: {} };
    const { unmount } = render(<WorkflowEditor initialSteps={[email]} semContaDeEmail />);
    expect(screen.getByRole("alert")).toHaveTextContent(/não tem conta de e-mail conectada/);
    unmount();
    const semPasso = render(<WorkflowEditor initialSteps={[espera]} semContaDeEmail />);
    expect(screen.queryByRole("alert")).toBeNull();
    semPasso.unmount();
    render(<WorkflowEditor initialSteps={[email]} />);
    expect(screen.queryByRole("alert")).toBeNull();
  });
});
