import { describe, it, expect } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import { KeyboardShortcutsDialog } from "../KeyboardShortcutsDialog";
import { SHORTCUT_VIEWS } from "../layout/nav-items";

/**
 * A-104: a ajuda tem de descrever o que a tecla realmente faz. O teste trava as
 * tres divergencias corrigidas: as 9 secoes nomeadas, o `Alt+D` e o `Esc` que
 * volta de tela (e nao so fecha dialogo).
 */
describe("KeyboardShortcutsDialog", () => {
  const abrir = () => {
    render(<KeyboardShortcutsDialog />);
    act(() => {
      fireEvent.keyDown(document, { key: "?" });
    });
  };

  it("nomeia cada secao de Alt+1 a Alt+9", () => {
    abrir();
    expect(SHORTCUT_VIEWS).toHaveLength(9);
    expect(screen.getByText("Dashboard")).toBeInTheDocument();
    expect(screen.getByText("Empresas")).toBeInTheDocument();
    expect(screen.getByText("Mapa de Empresas")).toBeInTheDocument();
    expect(screen.queryByText(/Alt\+1-9|1-9/)).toBeNull();
  });

  it("documenta Alt+D e o Esc que volta para a tela anterior", () => {
    abrir();
    expect(screen.getByText("Dashboard (atalho extra)")).toBeInTheDocument();
    expect(screen.getByText("Voltar para a tela anterior")).toBeInTheDocument();
    expect(
      screen.getByText("Fechar o diálogo ou menu aberto"),
    ).toBeInTheDocument();
  });
});
