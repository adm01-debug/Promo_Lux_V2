import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { DemoRouteBanner } from "@/components/lux/DemoRouteBanner";
import { precisaDeAvisoDemo } from "@/lib/demoRotas";

const estado = { demo: true };
const exitDemo = vi.fn();

vi.mock("@/contexts/demo-context", () => ({
  useDemo: () => ({ isDemoMode: estado.demo, enterDemo: vi.fn(), exitDemo }),
}));

const renderizar = (rota: string) =>
  render(
    <MemoryRouter initialEntries={[rota]}>
      <DemoRouteBanner />
    </MemoryRouter>,
  );

describe("DemoRouteBanner", () => {
  beforeEach(() => {
    estado.demo = true;
    exitDemo.mockClear();
  });

  it("aparece nas rotas de página própria sem dados de exemplo", () => {
    renderizar("/monitoring");
    expect(screen.getByText("Você está na demonstração")).toBeInTheDocument();
  });

  it("ignora barra final na comparação da rota", () => {
    renderizar("/settings/cnpj/");
    expect(screen.getByText("Você está na demonstração")).toBeInTheDocument();
  });

  it("não aparece fora da demonstração nem em rotas cobertas por dados de exemplo", () => {
    estado.demo = false;
    const { unmount } = renderizar("/monitoring");
    expect(screen.queryByText("Você está na demonstração")).not.toBeInTheDocument();
    unmount();

    estado.demo = true;
    renderizar("/");
    expect(screen.queryByText("Você está na demonstração")).not.toBeInTheDocument();
  });

  it("sair da demonstração desliga o modo", () => {
    renderizar("/admin/companies");
    fireEvent.click(screen.getByRole("button", { name: /Sair da demonstração/i }));
    expect(exitDemo).toHaveBeenCalledTimes(1);
  });

  it("compara rota e modo em precisaDeAvisoDemo", () => {
    expect(precisaDeAvisoDemo("/monitoring", true)).toBe(true);
    expect(precisaDeAvisoDemo("/monitoring/", true)).toBe(true);
    expect(precisaDeAvisoDemo("/monitoring", false)).toBe(false);
    expect(precisaDeAvisoDemo("/", true)).toBe(false);
  });
});
