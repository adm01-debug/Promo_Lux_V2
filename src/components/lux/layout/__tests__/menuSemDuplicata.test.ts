import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { NAV_ITEMS, isNavLink } from "@/components/lux/layout/nav-items";

/**
 * GUARDA DO MENU (A-102).
 *
 * O menu tinha "Status do Sistema" e "Monitoramento" lado a lado — telas
 * diferentes com nome parecido — e a tela "Automações (Tempo Real)" aparecia
 * duas vezes: no menu lateral e como aba "Tempo Real" dentro de
 * `/monitoring`, renderizando o mesmo `AutomationsRealtimeView`. Esta guarda
 * impede os dois casos de voltarem.
 */
describe("menu sem duplicata (A-102)", () => {
  it("nenhum rótulo aparece duas vezes", () => {
    const rotulos = NAV_ITEMS.map((i) => i.label);
    const repetidos = rotulos.filter((r, i) => rotulos.indexOf(r) !== i);
    expect(repetidos).toEqual([]);
  });

  it("nenhum destino (view ou rota) aparece duas vezes", () => {
    const destinos = NAV_ITEMS.map((i) => (isNavLink(i) ? `path:${i.path}` : `view:${i.id}`));
    const repetidos = destinos.filter((d, i) => destinos.indexOf(d) !== i);
    expect(repetidos).toEqual([]);
  });

  it("o console técnico não repete a tela de automações em tempo real", () => {
    const pagina = fs.readFileSync(
      path.resolve(__dirname, "../../../../pages/Monitoring.tsx"),
      "utf8",
    );
    expect(pagina).not.toContain("<AutomationsRealtimeView");
    expect(pagina).not.toContain("import { AutomationsRealtimeView");
  });

  it("as duas telas de status têm nomes que se distinguem", () => {
    const status = NAV_ITEMS.filter((i) =>
      /status|monitora/i.test(i.label),
    ).map((i) => i.label);
    expect(status).toEqual(["Status do Sistema", "Monitoramento Técnico"]);
  });
});
