import { describe, it, expect } from "vitest";
import { capturarGraficos, svgParaXml, tituloDoGrafico, type GraficoCapturado } from "./graficosParaPDF";

/** Card no formato dos gráficos de Analytics: `.glass` com `<h3>` de título. */
function cardComGrafico(titulo: string, comSvg = true): HTMLElement {
  const card = document.createElement("div");
  card.className = "glass rounded-lg p-5";
  const h3 = document.createElement("h3");
  h3.textContent = titulo;
  card.appendChild(h3);
  if (comSvg) {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "recharts-surface");
    card.appendChild(svg);
  }
  return card;
}

const svgDo = (card: HTMLElement) => card.querySelector("svg.recharts-surface")!;

describe("snapshot dos gráficos no PDF (F4)", () => {
  it("usa o <h3> do card como título do gráfico", () => {
    const card = cardComGrafico("Empresas por Fonte");
    document.body.appendChild(card);
    expect(tituloDoGrafico(svgDo(card), 0)).toBe("Empresas por Fonte");
    document.body.removeChild(card);
  });

  it("cai no título posicional quando o card não tem <h3>", () => {
    const solto = document.createElement("div");
    document.body.appendChild(solto);
    expect(tituloDoGrafico(solto, 2)).toBe("Gráfico 3");
    document.body.removeChild(solto);
  });

  it("serializa com xmlns e tamanho explícito", () => {
    const card = cardComGrafico("Score IPC");
    document.body.appendChild(card);
    const xml = svgParaXml(svgDo(card));
    expect(xml).toContain('xmlns="http://www.w3.org/2000/svg"');
    expect(xml).toMatch(/width="\d+"/);
    expect(xml).toMatch(/height="\d+"/);
    document.body.removeChild(card);
  });

  it("ignora SVG sem dimensão em vez de gerar imagem vazia", async () => {
    const card = cardComGrafico("Crescimento");
    document.body.appendChild(card);
    const capturados: GraficoCapturado[] = await capturarGraficos(document.body);
    expect(capturados).toHaveLength(0);
    document.body.removeChild(card);
  });

  it("só considera os svg de gráfico do Recharts", async () => {
    const card = cardComGrafico("Fonte", false);
    card.appendChild(document.createElementNS("http://www.w3.org/2000/svg", "svg"));
    document.body.appendChild(card);
    expect(await capturarGraficos(document.body)).toHaveLength(0);
    document.body.removeChild(card);
  });
});
