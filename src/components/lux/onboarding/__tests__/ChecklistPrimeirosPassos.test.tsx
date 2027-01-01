import { describe, it, expect, vi, beforeEach } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { ChecklistPrimeirosPassos } from "../ChecklistPrimeirosPassos";
import type { PassoDoChecklist } from "@/hooks/useChecklistPrimeirosPassos";

const estado = vi.hoisted(() => ({
  passos: [] as PassoDoChecklist[],
  isLoading: false,
  isError: false,
}));

vi.mock("@/hooks/useChecklistPrimeirosPassos", () => ({
  useChecklistPrimeirosPassos: () => ({
    data: estado.passos,
    isLoading: estado.isLoading,
    isError: estado.isError,
  }),
}));

const CHAVE = "lux-checklist-primeiros-passos-dispensado";

function passo(over: Partial<PassoDoChecklist>): PassoDoChecklist {
  return {
    chave: "empresas",
    titulo: "Traga as primeiras empresas",
    descricao: "Importe uma planilha.",
    view: "companies",
    contagem: 0,
    feito: false,
    ...over,
  };
}

beforeEach(() => {
  localStorage.clear();
  estado.passos = [];
  estado.isLoading = false;
  estado.isError = false;
});

describe("ChecklistPrimeirosPassos", () => {
  it("mostra o progresso e os passos pendentes", () => {
    estado.passos = [
      passo({ chave: "empresas", contagem: 3, feito: true }),
      passo({ chave: "campanhas", titulo: "Monte uma campanha", descricao: "Campanha com link rastreado.", view: "campaigns" }),
    ];
    render(<ChecklistPrimeirosPassos onNavigate={vi.fn()} />);

    expect(screen.getByText("1 de 2 concluídos")).toBeTruthy();
    expect(screen.getByText("Monte uma campanha")).toBeTruthy();
    // Passo concluído continua visível, só não repete a descrição.
    expect(screen.getByText("Traga as primeiras empresas")).toBeTruthy();
    expect(screen.queryByText("Importe uma planilha.")).toBeNull();
  });

  it("leva para a tela do passo ao clicar", () => {
    const onNavigate = vi.fn();
    estado.passos = [passo({ chave: "campanhas", titulo: "Monte uma campanha", view: "campaigns" })];
    render(<ChecklistPrimeirosPassos onNavigate={onNavigate} />);

    fireEvent.click(screen.getByText("Monte uma campanha"));
    expect(onNavigate).toHaveBeenCalledWith("campaigns");
  });

  it("some quando todos os passos estão concluídos", () => {
    estado.passos = [passo({ contagem: 1, feito: true })];
    const { container } = render(<ChecklistPrimeirosPassos onNavigate={vi.fn()} />);
    expect(container.firstChild).toBeNull();
  });

  it("dispensa e não volta a aparecer nesta máquina", () => {
    estado.passos = [passo({})];
    const { container } = render(<ChecklistPrimeirosPassos onNavigate={vi.fn()} />);

    fireEvent.click(screen.getByLabelText("Não mostrar o checklist"));
    expect(localStorage.getItem(CHAVE)).toBe("true");
    expect(container.firstChild).toBeNull();
  });

  it("não renderiza enquanto carrega ou em erro", () => {
    estado.isLoading = true;
    const carregando = render(<ChecklistPrimeirosPassos onNavigate={vi.fn()} />);
    expect(carregando.container.firstChild).toBeNull();

    estado.isLoading = false;
    estado.isError = true;
    estado.passos = [passo({})];
    const erro = render(<ChecklistPrimeirosPassos onNavigate={vi.fn()} />);
    expect(erro.container.firstChild).toBeNull();
  });

  it("começa recolhido no Agente IA, para não cobrir o campo de mensagem", () => {
    estado.passos = [passo({ chave: "campanhas", titulo: "Monte uma campanha", view: "campaigns" })];
    render(<ChecklistPrimeirosPassos onNavigate={vi.fn()} viewAtiva="ai-agent" />);

    expect(screen.queryByText("Monte uma campanha")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /Primeiros passos 0\/1/ }));
    expect(screen.getByText("Monte uma campanha")).toBeTruthy();
  });

  it("começa recolhido em tela abaixo de 1024 px", () => {
    const original = window.matchMedia;
    window.matchMedia = (query: string) => ({ ...original(query), matches: query === "(max-width: 1023px)" });
    estado.passos = [passo({ chave: "campanhas", titulo: "Monte uma campanha", view: "campaigns" })];
    try {
      render(<ChecklistPrimeirosPassos onNavigate={vi.fn()} viewAtiva="dashboard" />);
      expect(screen.queryByText("Monte uma campanha")).toBeNull();
      expect(screen.getByRole("button", { name: /Primeiros passos 0\/1/ })).toBeTruthy();
    } finally {
      window.matchMedia = original;
    }
  });

  it("lembra a escolha de recolher", () => {
    estado.passos = [passo({ chave: "campanhas", titulo: "Monte uma campanha", view: "campaigns" })];
    const primeira = render(<ChecklistPrimeirosPassos onNavigate={vi.fn()} viewAtiva="dashboard" />);
    fireEvent.click(screen.getByLabelText("Recolher checklist"));
    primeira.unmount();

    render(<ChecklistPrimeirosPassos onNavigate={vi.fn()} viewAtiva="dashboard" />);
    expect(screen.queryByText("Monte uma campanha")).toBeNull();
  });
});
