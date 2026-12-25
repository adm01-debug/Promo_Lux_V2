import { describe, it, expect, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";

/**
 * A-008 (etapa 12) ? a matriz nao pode prometer permissao que o banco nao
 * aplica. Integracoes, membros e convites nao tem `has_permission` nas
 * policies: liberar essas linhas na tela nao mudaria nada no servidor.
 */

const toggle = vi.fn();

vi.mock("@/hooks/useRolePermissions", () => ({
  useRolePermissions: () => ({
    data: [],
    isLoading: false,
    isError: false,
    error: null,
    byKey: new Map(),
    toggle: { mutate: toggle, isPending: false },
    resetToDefault: { mutate: vi.fn(), isPending: false },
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
