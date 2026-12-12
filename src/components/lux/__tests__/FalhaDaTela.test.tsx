import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { FalhaDaTela } from "@/components/lux/FalhaDaTela";

describe("FalhaDaTela - fallback do boundary por tela (F32)", () => {
  it("explica o erro na tela e oferece voltar ao Dashboard", () => {
    const onVoltar = vi.fn();
    render(<FalhaDaTela onVoltar={onVoltar} />);
    expect(screen.getByRole("alert")).toHaveTextContent("Esta tela nÃ£o carregou");
    fireEvent.click(screen.getByRole("button", { name: /Ir para o Dashboard/ }));
    expect(onVoltar).toHaveBeenCalledTimes(1);
  });
});
