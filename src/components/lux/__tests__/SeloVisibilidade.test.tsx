import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";

import { SeloVisibilidade } from "../SeloVisibilidade";

/**
 * Gap A4: o selo existe para avisar que o registro NAO e da organizacao
 * inteira. Em `org` (padrao de toda linha) ele precisa sumir, senao a lista
 * ganha um selo por linha sem informar nada.
 */
describe("SeloVisibilidade", () => {
  it("nao renderiza nada quando a visibilidade e da organizacao", () => {
    const { container } = render(<SeloVisibilidade visibility="org" />);
    expect(container).toBeEmptyDOMElement();
  });

  it("nao renderiza nada quando a visibilidade vem nula ou desconhecida", () => {
    const { container: nulo } = render(<SeloVisibilidade visibility={null} />);
    expect(nulo).toBeEmptyDOMElement();
    const { container: lixo } = render(
      <SeloVisibilidade visibility="qualquer-coisa" />,
    );
    expect(lixo).toBeEmptyDOMElement();
  });

  it("mostra 'So eu' com a descricao no title quando e privado", () => {
    render(<SeloVisibilidade visibility="private" />);
    const selo = screen.getByTitle(
      "Ninguém além do dono enxerga este registro.",
    );
    expect(selo).toHaveTextContent("Só eu");
  });

  it("mostra 'Meu time' com a descricao no title quando e do time", () => {
    render(<SeloVisibilidade visibility="team" />);
    const selo = screen.getByTitle(
      "Só quem está em um time do dono do registro enxerga.",
    );
    expect(selo).toHaveTextContent("Meu time");
  });
});
