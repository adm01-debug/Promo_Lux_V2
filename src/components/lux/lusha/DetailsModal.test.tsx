import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { DetailsModal } from "./DetailsModal";
import type { DecisionMaker } from "./types";

// R32 do ADR 025: o modal saiu do `LushaIntelligenceView` sem mudar o JSX.
// O teste trava o que a view delegava: título por tipo, contagem, contexto do
// decisor, lista na ordem original e o fechar devolvendo ao pai.

const makeDM = (over: Partial<DecisionMaker> = {}): DecisionMaker => ({
  id: "dm-1",
  fullName: "Ana Silva",
  jobTitle: "Diretora Comercial",
  departments: ["Comercial"],
  seniority: "director",
  company: "Ambev",
  location: "São Paulo, BR",
  linkedin: "https://linkedin.com/in/ana-silva",
  hasEmail: true,
  hasPhone: true,
  emailCredits: 1,
  phoneCredits: 1,
  ...over,
});

describe("DetailsModal", () => {
  it("fechado nao renderiza conteudo", () => {
    render(<DetailsModal state={null} onClose={() => {}} />);
    expect(screen.queryByText(/Certificações/)).toBeNull();
  });

  it("certificacoes: titulo, contagem e contexto do decisor", () => {
    render(
      <DetailsModal
        state={{
          type: "certifications",
          dm: makeDM({ linkedinCertifications: ["AWS SA", "PMP"] }),
        }}
        onClose={() => {}}
      />,
    );
    expect(screen.getByText("Certificações (2)")).toBeTruthy();
    expect(
      screen.getByText(/Ana Silva — Diretora Comercial @ Ambev/),
    ).toBeTruthy();
    expect(screen.getByText("AWS SA")).toBeTruthy();
    expect(screen.getByText("PMP")).toBeTruthy();
  });

  it("cursos e premios usam o titulo certo", () => {
    const { unmount } = render(
      <DetailsModal
        state={{
          type: "courses",
          dm: makeDM({ linkedinCourses: ["SQL avançado"] }),
        }}
        onClose={() => {}}
      />,
    );
    expect(screen.getByText("Cursos (1)")).toBeTruthy();
    unmount();

    render(
      <DetailsModal
        state={{
          type: "awards",
          dm: makeDM({ linkedinAwards: ["Top Seller"] }),
        }}
        onClose={() => {}}
      />,
    );
    expect(screen.getByText("Prêmios (1)")).toBeTruthy();
    expect(screen.getByText("Top Seller")).toBeTruthy();
  });

  it("lista vazia mostra o estado de vazio, nao erro", () => {
    render(
      <DetailsModal
        state={{ type: "courses", dm: makeDM() }}
        onClose={() => {}}
      />,
    );
    expect(screen.getByText("Cursos (0)")).toBeTruthy();
    expect(screen.getByText("Nenhum item disponível.")).toBeTruthy();
  });

  it("mantem a ordem original dos itens", () => {
    render(
      <DetailsModal
        state={{
          type: "certifications",
          dm: makeDM({ linkedinCertifications: ["Z", "A", "M"] }),
        }}
        onClose={() => {}}
      />,
    );
    const itens = screen.getAllByText(/^(Z|A|M)$/).map((el) => el.textContent);
    expect(itens).toEqual(["Z", "A", "M"]);
  });

  it("fecha pelo botao de fechar e avisa o pai uma vez", () => {
    const onClose = vi.fn();
    render(
      <DetailsModal
        state={{ type: "awards", dm: makeDM({ linkedinAwards: ["X"] }) }}
        onClose={onClose}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: /fechar/i }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
