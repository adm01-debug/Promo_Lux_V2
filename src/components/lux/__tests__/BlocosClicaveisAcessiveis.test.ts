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
    expect(fonte).toMatch(/role="button"|role=\{navegavel/);
    expect(fonte).toMatch(/tabIndex=\{?0\}?|tabIndex=\{navegavel/);
    expect(fonte).toMatch(/onKeyDown=/);
    expect(fonte).toMatch(/aria-label=/);
  });
});

describe("helper de teclado", () => {
  it("abre com Enter e com Espaco, e ignora outras teclas", async () => {
    const { aoTeclarAbrir } = await import("@/lib/teclado");
    let aberturas = 0;
    const tratador = aoTeclarAbrir(() => { aberturas += 1; });
    const alvo = { currentTarget: {}, target: {} } as unknown as HTMLElement;
    const evento = (key: string) => ({
      key,
      target: alvo,
      currentTarget: alvo,
      preventDefault: () => undefined,
    });
    tratador(evento("Enter") as never);
    tratador(evento(" ") as never);
    tratador(evento("Tab") as never);
    expect(aberturas).toBe(2);
  });

  it("nao dispara quando o foco esta num controle de dentro do bloco", async () => {
    const { aoTeclarAbrir } = await import("@/lib/teclado");
    let aberturas = 0;
    const tratador = aoTeclarAbrir(() => { aberturas += 1; });
    const evento = {
      key: "Enter",
      target: { id: "botao-interno" },
      currentTarget: { id: "linha" },
      preventDefault: () => undefined,
    };
    tratador(evento as never);
    expect(aberturas).toBe(0);
  });
});
