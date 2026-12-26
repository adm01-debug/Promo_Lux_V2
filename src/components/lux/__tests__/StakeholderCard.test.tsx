import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { mockFramerMotion } from "@/test/mockFramerMotion";

vi.mock("framer-motion", () => mockFramerMotion());

const historico = vi.hoisted(() => ({ chamadas: [] as Array<{ id: string; email: string | null }> }));

vi.mock("@/hooks/useContactTimeline", () => ({
  useContactTimeline: (id: string, email: string | null) => {
    historico.chamadas.push({ id, email });
    return {
      data: [{ id: "evento-contato-1", action: "Link clicado", type: "engagement", date: "02 de jan. de 2026", detail: "Prospecção Q1" }],
      isLoading: false,
      isError: false,
    };
  },
}));

import { StakeholderCard } from "../stakeholders/StakeholderCard";
import { getInitials, getSeniority, getScoreGradient } from "../stakeholders/stakeholder-utils";

describe("StakeholderCard utilities", () => {
  it("getInitials returns first+last initials", () => {
    expect(getInitials("Carlos Mendes")).toBe("CM");
    expect(getInitials("Ana")).toBe("AN");
  });

  // E054: empresa sem nome (ou com espaços) não pode quebrar a ficha.
  it("getInitials devolve vazio para nome ausente", () => {
    expect(getInitials("")).toBe("");
    expect(getInitials("   ")).toBe("");
    expect(getInitials("  Maria   Souza Lima  ")).toBe("ML");
  });

  it("getSeniority returns correct config", () => {
    expect(getSeniority("c-level").label).toBe("C-Level");
    expect(getSeniority(null).label).toBe("Outro");
  });

  it("getScoreGradient returns gradient classes", () => {
    expect(getScoreGradient(90)).toContain("success");
    expect(getScoreGradient(50)).toContain("warning");
    expect(getScoreGradient(30)).toContain("destructive");
  });
});

describe("StakeholderCard", () => {
  const stakeholder = {
    id: "s1",
    full_name: "Carlos Mendes",
    role: "CTO",
    department: "Tecnologia",
    seniority: "c-level",
    email: "carlos@test.com",
    linkedin_url: "https://linkedin.com/in/carlos",
    confidence_score: 92,
    tags: ["decisor", "tech"],
  };

  const defaultProps = {
    stakeholder,
    index: 0,
    isExpanded: false,
    copiedEmail: null,
    onToggleExpand: vi.fn(),
    onCopyEmail: vi.fn(),
  };

  // E100/G02-B3: o cartão expandido mostra a conversa inteira com a pessoa.
  it("mostra o histórico do contato ao expandir o cartão", () => {
    historico.chamadas.length = 0;
    const { rerender } = render(<StakeholderCard {...defaultProps} />);
    expect(screen.queryByTestId("historico-contato")).not.toBeInTheDocument();

    rerender(<StakeholderCard {...defaultProps} isExpanded />);
    expect(screen.getByTestId("historico-contato")).toBeInTheDocument();
    expect(screen.getByText("Link clicado")).toBeInTheDocument();
    expect(historico.chamadas.at(-1)).toEqual({ id: "s1", email: "carlos@test.com" });
  });

  it("renders name, role, and score", () => {
    render(<StakeholderCard {...defaultProps} />);
    expect(screen.getByText("Carlos Mendes")).toBeInTheDocument();
    expect(screen.getByText("CTO")).toBeInTheDocument();
    expect(screen.getByText("92")).toBeInTheDocument();
  });

  it("renders seniority and department badges", () => {
    render(<StakeholderCard {...defaultProps} />);
    expect(screen.getByText("C-Level")).toBeInTheDocument();
    expect(screen.getByText("Tecnologia")).toBeInTheDocument();
  });

  it("renders tags", () => {
    render(<StakeholderCard {...defaultProps} />);
    expect(screen.getByText("#decisor")).toBeInTheDocument();
    expect(screen.getByText("#tech")).toBeInTheDocument();
  });

  it("calls onCopyEmail when email is clicked", () => {
    const onCopyEmail = vi.fn();
    render(<StakeholderCard {...defaultProps} onCopyEmail={onCopyEmail} />);
    fireEvent.click(screen.getByText("carlos@test.com"));
    expect(onCopyEmail).toHaveBeenCalledWith("carlos@test.com");
  });

  it("renders LinkedIn link", () => {
    render(<StakeholderCard {...defaultProps} />);
    expect(screen.getByText("LinkedIn")).toBeInTheDocument();
  });

  it("expande o contato quando isExpanded e verdadeiro", () => {
    const { container } = render(<StakeholderCard {...defaultProps} isExpanded />);
    expect(container.querySelector(".ring-1")).not.toBeNull();
    expect(container.querySelector(".break-all")).not.toBeNull();
  });

  it("shows 'Sem dados de contato' when no email/linkedin", () => {
    render(<StakeholderCard {...defaultProps} stakeholder={{ ...stakeholder, email: null, linkedin_url: null }} />);
    expect(screen.getByText("Sem dados de contato")).toBeInTheDocument();
  });
});
