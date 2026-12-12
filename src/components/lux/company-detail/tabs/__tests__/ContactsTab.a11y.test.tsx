import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { mockFramerMotion } from "@/test/mockFramerMotion";

vi.mock("framer-motion", () => mockFramerMotion());

import { ContactsTab } from "../ContactsTab";

/**
 * Regressao: os botoes de icone (sem texto visivel) precisam de nome acessivel
 * proprio. `title` nao serve como nome no leitor de tela nem no toque, entao o
 * botao precisa de `aria-label`.
 */
describe("ContactsTab acessibilidade dos botoes de icone", () => {
  const contato = {
    id: "c1",
    full_name: "Ana Souza",
    role: "Diretora",
    email: "ana@exemplo.com",
    linkedin_url: "https://linkedin.com/in/anasouza",
    confidence_score: 80,
  } as never;

  it("botao de e-mail tem nome acessivel com o endereco do contato", () => {
    render(<ContactsTab contacts={[contato]} isLoading={false} />);
    const link = screen.getByRole("link", {
      name: "Enviar e-mail para ana@exemplo.com",
    });
    expect(link).toHaveAttribute("href", "mailto:ana@exemplo.com");
  });

  it("botao de LinkedIn tem nome acessivel", () => {
    render(<ContactsTab contacts={[contato]} isLoading={false} />);
    const link = screen.getByRole("link", {
      name: "Abrir o LinkedIn do contato",
    });
    expect(link).toHaveAttribute("href", "https://linkedin.com/in/anasouza");
  });
});
