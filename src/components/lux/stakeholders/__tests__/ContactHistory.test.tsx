import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import { ContactHistory } from "../ContactHistory";

const mockUse = vi.fn();
vi.mock("@/hooks/useContactTimeline", () => ({
  useContactTimeline: (...a: unknown[]) => mockUse(...a),
}));

const resumo = { campanhas: 0, aberturas: 0, respostas: 0, bloqueado: false, motivoBloqueio: null };

describe("E100 — gaveta Histórico do contato", () => {
  beforeEach(() => mockUse.mockReset());

  it("não renderiza nem busca nada enquanto o cartão está fechado", () => {
    render(<ContactHistory stakeholderId="s1" aberto={false} />);
    // Fechado, o hook nem e chamado: a lista de contatos pode ter centenas de
    // cartoes e nenhum pode disparar consulta antes do clique.
    expect(mockUse).not.toHaveBeenCalled();
    expect(screen.queryByText("Histórico")).toBeNull();
  });

  it("avisa que está carregando", () => {
    mockUse.mockReturnValue({ data: undefined, isLoading: true, isError: false });
    render(<ContactHistory stakeholderId="s1" aberto />);
    expect(screen.getByText(/Carregando histórico/)).toBeTruthy();
  });

  it("mostra erro em vez de gaveta vazia", () => {
    mockUse.mockReturnValue({ data: undefined, isLoading: false, isError: true });
    render(<ContactHistory stakeholderId="s1" aberto />);
    expect(screen.getByRole("alert")).toBeTruthy();
    expect(screen.getByText(/Não foi possível carregar o histórico/)).toBeTruthy();
  });

  it("distingue contato sem histórico de falha", () => {
    mockUse.mockReturnValue({ data: { timeline: [], resumo }, isLoading: false, isError: false });
    render(<ContactHistory stakeholderId="s1" aberto />);
    expect(screen.getByText(/Sem eventos registrados/)).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("lista os eventos e o resumo de campanhas", () => {
    mockUse.mockReturnValue({
      data: {
        timeline: [
          { id: "a", action: "E-mail aberto", type: "engagement", date: "02 mar 2026", detail: "Inverno" },
          { id: "b", action: "Negócio aberto: Brindes", type: "qualification", date: "01 mar 2026", detail: "Contato principal" },
        ],
        resumo: { campanhas: 1, aberturas: 3, respostas: 1, bloqueado: false, motivoBloqueio: null },
      },
      isLoading: false,
      isError: false,
    });
    render(<ContactHistory stakeholderId="s1" aberto />);
    expect(screen.getByText("E-mail aberto")).toBeTruthy();
    expect(screen.getByText("Negócio aberto: Brindes")).toBeTruthy();
    expect(screen.getByText(/1 campanha · 3 aberturas · 1 resposta/)).toBeTruthy();
    expect(screen.queryByText(/Não contatar/)).toBeNull();
  });

  it("grita quando a pessoa não pode mais ser contatada", () => {
    // O caso que mais importa: consentimento revogado ou descadastro. Antes
    // disso a tela não dizia nada e o vendedor mandava e-mail assim mesmo.
    mockUse.mockReturnValue({
      data: {
        timeline: [
          { id: "c", action: "Consentimento revogado", type: "consent-gap", date: "02 mar 2026", detail: "Marketing" },
        ],
        resumo: { campanhas: 2, aberturas: 0, respostas: 0, bloqueado: true, motivoBloqueio: "Pediu descadastro" },
      },
      isLoading: false,
      isError: false,
    });
    render(<ContactHistory stakeholderId="s1" aberto />);
    expect(screen.getByText("Não contatar: Pediu descadastro")).toBeTruthy();
    expect(screen.getByText("Consentimento revogado")).toBeTruthy();
  });

  it("resume os negócios e o último toque e pinta de vermelho só o que bloqueia", () => {
    mockUse.mockReturnValue({
      data: {
        timeline: [
          { id: "n", action: "Negócio aberto: Brindes", type: "qualification", date: "05 mar 2026", detail: "" },
          { id: "e", action: "E-mail aberto", type: "engagement", date: "02 mar 2026", detail: "Inverno" },
        ],
        resumo,
        negocios: 2,
        consentimentos: [
          { finalidade: "analytics", status: "ativo", em: null },
          { finalidade: "marketing_email", status: "revogado", em: null },
        ],
      },
      isLoading: false,
      isError: false,
    });
    render(<ContactHistory stakeholderId="s1" aberto />);
    expect(screen.getByText("2 negócios")).toBeTruthy();
    expect(screen.getByText("Último toque: E-mail aberto em 02 mar 2026")).toBeTruthy();
    expect(screen.getByText("Analytics").className).toContain("success");
    expect(screen.getByText("Comunicação de marketing").className).toContain("destructive");
  });
});
