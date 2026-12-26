/**
 * Snapshot dos gráficos para o PDF de Analytics (gap F4).
 *
 * Os gráficos da tela são SVG do Recharts. Para entrar no PDF eles precisam
 * virar PNG: serializa-se o `<svg>`, desenha-se num canvas e exporta-se como
 * data URL. O Recharts escreve `fill`/`stroke` como atributos de apresentação,
 * então o desenho sobrevive à serialização sem o CSS da página.
 */

import { reportarErroNoNavegador } from "@/lib/reportarErroNoNavegador";

export interface GraficoCapturado {
  titulo: string;
  png: string;
}

/** Fundo do canvas: mesmo `#0A0D14` do tema escuro, para as barras não sumirem. */
const FUNDO = "#0A0D14";

/** Escala do canvas — 2x deixa o texto do eixo legível no PDF. */
const ESCALA = 2;

/** Raiz mínima de SVG usada aqui (aceita `SVGSVGElement` e dublês de teste). */
interface SvgLike {
  getBoundingClientRect(): { width: number; height: number };
  cloneNode(deep: boolean): unknown;
  getAttribute(nome: string): string | null;
  setAttribute(nome: string, valor: string): void;
  parentElement: Element | null;
  closest(seletor: string): Element | null;
}

/** Título do gráfico: o `<h3>` do card que o contém; senão, posição na tela. */
export function tituloDoGrafico(svg: SvgLike, indice: number): string {
  const card = svg.closest(".glass") ?? svg.closest("[data-grafico]");
  const h3 = card?.querySelector("h3");
  const texto = (h3?.textContent ?? "").trim();
  return texto || `Gráfico ${indice + 1}`;
}

/** Serializa o SVG com tamanho explícito e `xmlns` (sem eles a imagem não abre). */
export function svgParaXml(svg: SvgLike): string {
  const clone = svg.cloneNode(true) as SvgLike;
  const { width, height } = svg.getBoundingClientRect();
  const largura = Math.max(1, Math.round(width));
  const altura = Math.max(1, Math.round(height));
  clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  if (!clone.getAttribute("width")) clone.setAttribute("width", String(largura));
  if (!clone.getAttribute("height")) clone.setAttribute("height", String(altura));
  const serializador = new XMLSerializer();
  return serializador.serializeToString(clone as unknown as Node);
}

async function desenhaPng(xml: string, largura: number, altura: number): Promise<string> {
  const imagem = new Image();
  const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(xml)}`;
  await new Promise<void>((resolve, reject) => {
    imagem.onload = () => resolve();
    imagem.onerror = () => reject(new Error("svg nao rasterizou"));
    imagem.src = url;
  });
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(largura * ESCALA);
  canvas.height = Math.round(altura * ESCALA);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas 2d indisponivel");
  ctx.fillStyle = FUNDO;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(imagem, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/png");
}

/**
 * Captura todos os gráficos Recharts presentes em `raiz`.
 *
 * Gráfico que falha (canvas bloqueado, SVG sem dimensão) é **omitido**, com aviso
 * no console: o PDF sai sem ele em vez de abortar a exportação inteira.
 */
export async function capturarGraficos(raiz: ParentNode): Promise<GraficoCapturado[]> {
  const svgs = Array.from(raiz.querySelectorAll<SVGSVGElement>("svg.recharts-surface"));
  const capturados: GraficoCapturado[] = [];

  for (const [indice, svg] of svgs.entries()) {
    try {
      const { width, height } = svg.getBoundingClientRect();
      if (width < 8 || height < 8) continue;
      const png = await desenhaPng(svgParaXml(svg as unknown as SvgLike), width, height);
      capturados.push({ titulo: tituloDoGrafico(svg as unknown as SvgLike, indice), png });
    } catch (erro) {
      reportarErroNoNavegador("capturarGraficos: grafico ignorado", erro);
    }
  }

  return capturados;
}
