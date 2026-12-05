import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { LuxImage } from "../LuxImage";

describe("LuxImage", () => {
  it("mostra fallback quando não há src", () => {
    render(<LuxImage src="" alt="logo" />);
    expect(screen.getByText("N/A")).toBeInTheDocument();
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });

  it("mostra o ícone de fallback (não o texto N/A) quando o consumidor passa fallbackIcon", () => {
    const { container } = render(
      <LuxImage
        src=""
        alt="logo"
        fallbackIcon={<span data-testid="icone" />}
      />,
    );
    expect(screen.getByTestId("icone")).toBeInTheDocument();
    expect(screen.queryByText("N/A")).not.toBeInTheDocument();
    expect(container.querySelector("img")).toBeNull();
  });

  it("troca para o fallback quando a imagem falha (antes ficava um buraco vazio)", () => {
    render(
      <LuxImage
        src="https://exemplo.invalido/x.png"
        alt="logo"
        fallbackIcon={<span data-testid="icone" />}
      />,
    );
    const img = screen.getByRole("img") as HTMLImageElement;
    fireEvent.error(img);
    expect(screen.getByTestId("icone")).toBeInTheDocument();
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });

  it("aplica lazy loading e alt por padrão", () => {
    render(<LuxImage src="https://exemplo.com/x.png" alt="Logo da empresa" />);
    const img = screen.getByRole("img") as HTMLImageElement;
    expect(img).toHaveAttribute("loading", "lazy");
    expect(img).toHaveAttribute("decoding", "async");
    expect(img).toHaveAttribute("alt", "Logo da empresa");
  });

  it("preserva onLoad e onError do consumidor", () => {
    const onLoad = vi.fn();
    const onError = vi.fn();
    render(
      <LuxImage
        src="https://exemplo.com/x.png"
        alt="logo"
        onLoad={onLoad}
        onError={onError}
      />,
    );
    const img = screen.getByRole("img") as HTMLImageElement;
    fireEvent.load(img);
    fireEvent.error(img);
    expect(onLoad).toHaveBeenCalledTimes(1);
    expect(onError).toHaveBeenCalledTimes(1);
  });
});
