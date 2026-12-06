import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import { CopyButton } from "./CopyButton";

// N15: o botao diz o que vai copiar antes do clique e confirma depois.
describe("CopyButton", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    Object.assign(navigator, {
      clipboard: { writeText: vi.fn().mockResolvedValue(undefined) },
    });
  });

  it("copia o texto e troca o rotulo para Copiado", () => {
    render(<CopyButton text="contato@empresa.com" />);
    fireEvent.click(
      screen.getByRole("button", { name: "Copiar contato@empresa.com" }),
    );
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith(
      "contato@empresa.com",
    );
    expect(screen.getByRole("button", { name: "Copiado" })).toBeTruthy();
  });

  it("volta ao rotulo normal depois de 1,5s", () => {
    render(<CopyButton text="11999998888" />);
    fireEvent.click(screen.getByRole("button", { name: "Copiar 11999998888" }));
    act(() => {
      vi.advanceTimersByTime(1500);
    });
    expect(
      screen.getByRole("button", { name: "Copiar 11999998888" }),
    ).toBeTruthy();
  });
});
