import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";

const navigateToPath = vi.hoisted(() => vi.fn());
vi.mock("@/lib/deepLink", () => ({ navigateToPath }));

const { VoltarAoApp } = await import("../VoltarAoApp");

beforeEach(() => navigateToPath.mockReset());

describe("VoltarAoApp (A-099)", () => {
  it("volta ao app pelo roteador, sem recarregar a pagina", () => {
    render(<VoltarAoApp />);

    fireEvent.click(screen.getByRole("button", { name: /Voltar ao app/i }));
    expect(navigateToPath).toHaveBeenCalledWith("/");
  });

  it("aceita outro destino e outro rotulo", () => {
    render(<VoltarAoApp para="/monitoring" rotulo="Voltar ao monitoramento" />);

    fireEvent.click(screen.getByRole("button", { name: /Voltar ao monitoramento/i }));
    expect(navigateToPath).toHaveBeenCalledWith("/monitoring");
  });
});
