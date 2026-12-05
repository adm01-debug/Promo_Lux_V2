import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { GradientAvatar } from "../GradientAvatar";

describe("GradientAvatar", () => {
  it("usa as iniciais quando não há src", () => {
    render(<GradientAvatar name="Joaquim Ataides" />);
    expect(screen.getByText("JA")).toBeInTheDocument();
  });

  it("troca para as iniciais quando a imagem falha (antes ficava ícone quebrado)", () => {
    render(
      <GradientAvatar
        name="Joaquim Ataides"
        src="https://exemplo.invalido/a.png"
      />,
    );
    const img = screen.getByRole("img");
    expect(img).toHaveAttribute("src", "https://exemplo.invalido/a.png");
    fireEvent.error(img);
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
    expect(screen.getByText("JA")).toBeInTheDocument();
  });

  it("renderiza a imagem quando há src válido", () => {
    render(<GradientAvatar name="Ana" src="https://exemplo.com/a.png" />);
    expect(screen.getByRole("img")).toHaveAttribute("alt", "Ana");
  });
});
