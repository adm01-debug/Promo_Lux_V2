import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

// A-092 / E090: quem não usa mouse precisa conseguir abrir linha, cartão e
// item de lista, e ouvir um nome decente em botão que só tem ícone.
const BLOCOS = [
  "src/components/lux/companies/CompanyTableRow.tsx",
  "src/components/lux/deals/DealCard.tsx",
  "src/components/lux/stakeholders/StakeholderCard.tsx",
  "src/components/lux/AutomationsList.tsx",
  "src/components/lux/ActivityFeed.tsx",
];

describe("blocos clicaveis abrem pelo teclado", () => {
  it.each(BLOCOS)("%s declara role, tabIndex e onKeyDown", (relativo) => {
    const fonte = readFileSync(join(process.cwd(), relativo), "utf-8");
    expect(fonte).toMatch(/role="button"|role=\{\(?.*?(deal|enrichment|navegavel)/);
    expect(fonte).toMatch(/tabIndex=\{?0\}?|tabIndex=\{\(?/);
    expect(fonte).toMatch(/onKeyDown=/);
    expect(fonte).toMatch(/aria-label=/);
  });
});

describe("helper de teclado", () => {
  it("abre com Enter e com Espaco, e ignora outras teclas", async () => {
    const { tecladoComoBotao } = await import("@/lib/tecladoDeBotao");
    let aberturas = 0;
    const tratador = tecladoComoBotao(() => { aberturas += 1; });
    const alvo = { currentTarget: {}, target: {} } as unknown as HTMLElement;
    const evento = (key: string) => ({
      key,
      target: alvo,
      currentTarget: alvo,
      preventDefault: () => undefined,
      stopPropagation: () => undefined,
    });
    const e1 = evento("Enter") as never;
    tratador(e1);
    tratador(evento(" ") as never);
    tratador(evento("Tab") as never);
    expect(aberturas).toBe(2);
  });

  it("nao deixa o Espaco rolar a pagina nem vazar para o cartao de fora", async () => {
    const { tecladoComoBotao } = await import("@/lib/tecladoDeBotao");
    let aberturas = 0;
    const tratador = tecladoComoBotao(() => { aberturas += 1; });
    const chamadas: string[] = [];
    const alvo = {};
    tratador({
      key: " ",
      target: alvo,
      currentTarget: alvo,
      preventDefault: () => chamadas.push("preventDefault"),
      stopPropagation: () => chamadas.push("stopPropagation"),
    } as never);
    expect(aberturas).toBe(1);
    expect(chamadas).toEqual(["preventDefault", "stopPropagation"]);
  });
});
