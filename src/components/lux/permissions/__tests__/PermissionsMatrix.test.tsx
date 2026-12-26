import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, within, fireEvent } from "@testing-library/react";

/**
 * A-008 (etapa 12) ? a matriz nao pode prometer permissao que o banco nao
 * aplica. Integracoes, membros e convites nao tem `has_permission` nas
 * policies: liberar essas linhas na tela nao mudaria nada no servidor.
 */

const toggle = vi.fn();
const resetToDefault = vi.fn();

vi.mock("@/hooks/useRolePermissions", () => ({
  useRolePermissions: () => ({
    data: [],
    isLoading: false,
    isError: false,
    error: null,
    byKey: new Map(),
    toggle: { mutate: toggle, isPending: false },
    resetToDefault: { mutate: resetToDefault, isPending: false },
  }),
}));

const { PermissionsMatrix } = await import("../PermissionsMatrix");

const linha = (rotulo: string) =>
  screen.getByText(rotulo).closest("tr") as HTMLTableRowElement;

describe("matriz de permissoes travadas (A-008 / etapa 12)", () => {
  it.each([
    [
      "API & Webhooks",
      "S\u00f3 o administrador libera integra\u00e7\u00f5es e chaves de API.",
    ],
    ["Membros", "S\u00f3 o administrador adiciona ou altera membros."],
    ["Convites", "S\u00f3 o administrador envia e revoga convites."],
  ])("%s aparece travada com explicacao", (rotulo, motivo) => {
    render(<PermissionsMatrix editable />);
    expect(
      within(linha(rotulo)).getByLabelText(`${rotulo}: ${motivo}`),
    ).toBeInTheDocument();
  });

  it.each(["API & Webhooks", "Membros", "Convites"])(
    "%s nao tem botao clicavel mesmo com a matriz editavel",
    (rotulo) => {
      render(<PermissionsMatrix editable />);
      expect(within(linha(rotulo)).queryAllByRole("button")).toHaveLength(0);
    },
  );

  it("uma entidade de negocio continua editavel", () => {
    render(<PermissionsMatrix editable />);
    expect(
      within(linha("Deals")).getAllByRole("button").length,
    ).toBeGreaterThan(0);
  });
});

/**
 * "Restaurar padrao" reescreve a matriz inteira da organizacao (todos os
 * papeis) e nao tem desfazer: o clique precisa passar pela confirmacao.
 */
describe("restaurar padrao pede confirmacao", () => {
  beforeEach(() => resetToDefault.mockClear());

  const clicarRestaurar = () => {
    render(<PermissionsMatrix editable />);
    fireEvent.click(
      screen.getByRole("button", { name: "Restaurar padr\u00e3o" }),
    );
  };

  it("o clique no botao nao dispara a acao, so abre o aviso", () => {
    clicarRestaurar();
    expect(resetToDefault).not.toHaveBeenCalled();
    expect(
      screen.getByText("Restaurar as permiss\u00f5es padr\u00e3o?"),
    ).toBeInTheDocument();
  });

  it("confirmar dispara a acao", () => {
    clicarRestaurar();
    fireEvent.click(
      within(screen.getByRole("alertdialog")).getByRole("button", {
        name: "Restaurar padr\u00e3o",
      }),
    );
    expect(resetToDefault).toHaveBeenCalledTimes(1);
  });

  it("o aviso diz que o reset vale para todos os papeis", () => {
    // Quem edita um papel so tende a achar que o reset atinge aquele papel; e a
    // parte da frase que nao pode se perder numa reescrita de texto.
    clicarRestaurar();
    const texto = screen.getByRole("alertdialog").textContent ?? "";
    expect(texto).toMatch(/todos\s+os\s+pap[eé]is/i);
    expect(texto).toMatch(/n[aã]o [eé] poss[ií]vel\s+desfazer/i);
  });

  it("cancelar nao dispara nada", () => {
    clicarRestaurar();
    fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(resetToDefault).not.toHaveBeenCalled();
  });
});
