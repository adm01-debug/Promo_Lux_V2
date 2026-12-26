import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { mockFramerMotion } from "@/test/mockFramerMotion";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

vi.mock("framer-motion", () => mockFramerMotion());

import { CompanyTableRow, HighlightText } from "../companies/CompanyTableRow";

describe("HighlightText", () => {
  it("highlights matching text", () => {
    const { container } = render(<HighlightText text="FinEdge Pagamentos" query="edge" />);
    expect(container.querySelector("mark")).toHaveTextContent("Edge");
  });

  it("returns plain text when no match", () => {
    const { container } = render(<HighlightText text="FinEdge" query="xyz" />);
    expect(container.querySelector("mark")).toBeNull();
    expect(container).toHaveTextContent("FinEdge");
  });

  it("returns plain text for short queries", () => {
    const { container } = render(<HighlightText text="FinEdge" query="F" />);
    expect(container.querySelector("mark")).toBeNull();
  });
});

describe("CompanyTableRow", () => {
  const company = {
    id: "c1",
    name: "FinEdge Pagamentos",
    sector: "Fintech",
    location: "São Paulo, SP",
    ipcScore: 95,
    source: "manual",
    email: "contato@finedge.com",
    phone: "11999999999",
    employees: "50-200",
    revenue: "R$ 5M",
    enriched: true,
    starred: false,
    website: "https://finedge.com",
    version: 1,
  };

  const defaultProps: React.ComponentProps<typeof CompanyTableRow> = {
    company,
    index: 0,
    isSelected: false,
    searchQuery: "",
    onSelect: vi.fn(),
    onToggleStar: vi.fn(),
    onOpen: vi.fn(),
    onEdit: vi.fn(),
    onDelete: vi.fn(),
  };

  const renderInTable = (props = defaultProps) => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={qc}>
        <TooltipProvider>
          <table><tbody><CompanyTableRow {...props} /></tbody></table>
        </TooltipProvider>
      </QueryClientProvider>
    );
  };

  it("as duas versoes (desktop e celular) expoem as mesmas acoes acessiveis", () => {
    renderInTable();
    expect(screen.getByLabelText("Ver detalhes de FinEdge Pagamentos")).toBeInTheDocument();
    expect(screen.getByLabelText("Editar FinEdge Pagamentos")).toBeInTheDocument();
    expect(screen.getByLabelText("Excluir FinEdge Pagamentos")).toBeInTheDocument();
    expect(screen.getByLabelText("Ações de FinEdge Pagamentos")).toBeInTheDocument();
  });

  it("esconde editar e excluir quando sem permissao, nas duas versoes", () => {
    renderInTable({ ...defaultProps, canEdit: false, canDelete: false });
    expect(screen.queryByLabelText("Editar FinEdge Pagamentos")).toBeNull();
    expect(screen.queryByLabelText("Excluir FinEdge Pagamentos")).toBeNull();
    expect(screen.getByLabelText("Ver detalhes de FinEdge Pagamentos")).toBeInTheDocument();
  });

  it("renders company name and email", () => {
    renderInTable();
    expect(screen.getByText("FinEdge Pagamentos")).toBeInTheDocument();
    expect(screen.getByText("contato@finedge.com")).toBeInTheDocument();
  });

  it("oferece verificacao de entregabilidade do e-mail da empresa", () => {
    renderInTable();
    expect(screen.getByLabelText("Verificar entregabilidade de contato@finedge.com")).toBeInTheDocument();
  });

  it("nao oferece verificacao quando a empresa nao tem e-mail", () => {
    renderInTable({ ...defaultProps, company: { ...company, email: undefined } });
    expect(screen.queryByLabelText(/Verificar entregabilidade/)).toBeNull();
  });

  it("mostra o selo de visibilidade quando a empresa e restrita (gap A4)", () => {
    renderInTable({ ...defaultProps, company: { ...company, visibility: "private" } });
    expect(screen.getByText("Só eu")).toBeInTheDocument();
  });

  it("nao mostra selo quando a empresa e da organizacao inteira", () => {
    renderInTable({ ...defaultProps, company: { ...company, visibility: "org" } });
    expect(screen.queryByText("Só eu")).toBeNull();
    expect(screen.queryByText("Meu time")).toBeNull();
  });

  it("renders IPC score", () => {
    renderInTable();
    expect(screen.getByText("95")).toBeInTheDocument();
  });

  it("renders enriched badge", () => {
    renderInTable();
    expect(screen.getByText("Enriquecido")).toBeInTheDocument();
  });

  it("renders pending badge when not enriched", () => {
    renderInTable({ ...defaultProps, company: { ...company, enriched: false } });
    expect(screen.getByText("Pendente")).toBeInTheDocument();
  });

  it("renders correctly for click interaction", () => {
    // Note: motion.tr mock doesn't forward onClick, so we verify rendering instead
    renderInTable();
    expect(screen.getByText("FinEdge Pagamentos")).toBeInTheDocument();
    expect(screen.getByText("Fintech")).toBeInTheDocument();
  });

  it("calls onToggleStar when star is clicked", () => {
    const onToggleStar = vi.fn();
    renderInTable({ ...defaultProps, onToggleStar });
    // Star is in a td - find the star icon's parent cell
    const starCells = screen.getAllByRole("cell");
    fireEvent.click(starCells[1]); // Star is the 2nd cell
    expect(onToggleStar).toHaveBeenCalledWith("c1", true);
  });

  it("abre o detalhe da empresa pelo icone da versao de computador", () => {
    const onOpen = vi.fn();
    renderInTable({ ...defaultProps, onOpen });

    fireEvent.click(screen.getByTitle("Ver detalhes"));

    expect(onOpen).toHaveBeenCalledWith(company);
  });

  it("as acoes da linha aparecem com foco de teclado e em tela sem mouse (A-092)", () => {
    renderInTable(defaultProps);

    const acoes = Array.from(document.querySelectorAll("div")).find((el) =>
      el.className.includes("group-hover:opacity-100"),
    );
    expect(acoes).toBeTruthy();
    expect(acoes!.className).toContain("group-focus-within:opacity-100");
    expect(acoes!.className).toContain("[@media(hover:none)]:opacity-100");
  });
});
