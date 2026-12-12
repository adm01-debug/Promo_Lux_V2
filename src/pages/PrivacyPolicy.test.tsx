import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import PrivacyPolicy from "./PrivacyPolicy";
import { ENCARREGADO } from "@/lib/encarregado-dados";

describe("PrivacyPolicy", () => {
  it("publica o encarregado com o mesmo nome e e-mail do módulo (art. 41, §1)", () => {
    render(
      <MemoryRouter>
        <PrivacyPolicy />
      </MemoryRouter>,
    );

    expect(screen.getByText(ENCARREGADO.nome)).toBeInTheDocument();
    // O canal de contato e o e-mail do DPO passaram a ser o mesmo endereco
    // (o antigo `suporte@lux-ai.com.br` nao resolve), entao a pagina renderiza
    // dois links para a mesma caixa.
    const links = screen.getAllByRole("link", { name: new RegExp(ENCARREGADO.email) });
    expect(links.length).toBeGreaterThan(0);
    for (const link of links) {
      expect(link).toHaveAttribute("href", expect.stringContaining(`mailto:${ENCARREGADO.email}`));
    }
  });

  it("nao publica canal de contato no dominio morto lux-ai.com.br", () => {
    expect(ENCARREGADO.canalPublico).not.toContain("lux-ai.com.br");
    render(
      <MemoryRouter>
        <PrivacyPolicy />
      </MemoryRouter>,
    );
    expect(screen.queryByText(/lux-ai\.com\.br/)).toBeNull();
  });
});
