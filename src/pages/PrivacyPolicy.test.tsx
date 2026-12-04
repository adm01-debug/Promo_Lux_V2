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
    expect(screen.getByRole("link", { name: new RegExp(ENCARREGADO.email) })).toHaveAttribute(
      "href",
      expect.stringContaining(`mailto:${ENCARREGADO.email}`),
    );
  });
});
