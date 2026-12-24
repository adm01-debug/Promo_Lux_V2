import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

/**
 * E048/E046/E148 — contraste WCAG AA dos 12 temas.
 *
 * Le os tokens de cor de `src/index.css` e verifica todo par texto/fundo que o
 * produto usa: texto sobre superfícies, texto sobre cores semânticas e as cores
 * semânticas usadas como texto (`--*-text`). Qualquer tema novo ou cor alterada
 * passa a ser conferido aqui, sem depender de inspeção visual.
 */

type HSL = { h: number; s: number; l: number };

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");

function lerTemas(css: string): Map<string, Map<string, HSL>> {
  const temas = new Map<string, Map<string, HSL>>();
  let atual: Map<string, HSL> | null = null;
  let i = 0;
  while (i < css.length) {
    const char = css[i];
    if (char === "{") {
      let j = i - 1;
      while (j >= 0 && css[j] !== "}") j -= 1;
      const seletor = css.slice(j + 1, i).trim().split("\n").pop() ?? "";
      const m = seletor.match(/\.(dark|light)(?:\[data-skin="(\w+)"\]|:not\(\[data-skin\]\))/);
      atual = null;
      if (m) {
        const chave = `${m[1]}/${m[2] ?? "gold"}`;
        atual = temas.get(chave) ?? new Map<string, HSL>();
        temas.set(chave, atual);
      }
      i += 1;
      continue;
    }
    if (char === "}") {
      atual = null;
      i += 1;
      continue;
    }
    if (atual) {
      const m = /^--([\w-]+):\s*([\d.]+)\s+([\d.]+)%\s+([\d.]+)%/.exec(css.slice(i, i + 80));
      if (m) {
        atual.set(m[1], { h: Number(m[2]), s: Number(m[3]), l: Number(m[4]) });
        i += m[0].length;
        continue;
      }
    }
    i += 1;
  }
  return temas;
}

function paraRgb({ h, s, l }: HSL): [number, number, number] {
  const sat = s / 100;
  const luz = l / 100;
  const c = (1 - Math.abs(2 * luz - 1)) * sat;
  const hp = (h % 360) / 60;
  const x = c * (1 - Math.abs((hp % 2) - 1));
  const tabela: [number, number, number][] = [
    [c, x, 0],
    [x, c, 0],
    [0, c, x],
    [0, x, c],
    [x, 0, c],
    [c, 0, x],
  ];
  const [r, g, b] = tabela[Math.floor(hp) % 6];
  const m = luz - c / 2;
  return [r + m, g + m, b + m];
}

function luminancia(rgb: [number, number, number]): number {
  const [r, g, b] = rgb.map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contraste(a: HSL, b: HSL): number {
  const la = luminancia(paraRgb(a));
  const lb = luminancia(paraRgb(b));
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

const PARES: [string, string][] = [
  ["foreground", "background"],
  ["card-foreground", "card"],
  ["popover-foreground", "popover"],
  ["primary-foreground", "primary"],
  ["secondary-foreground", "secondary"],
  ["muted-foreground", "muted"],
  ["accent-foreground", "accent"],
  ["destructive-foreground", "destructive"],
  ["success-foreground", "success"],
  ["warning-foreground", "warning"],
  ["info-foreground", "info"],
  ["sidebar-foreground", "sidebar-background"],
  ["sidebar-primary-foreground", "sidebar-primary"],
  ["sidebar-accent-foreground", "sidebar-accent"],
  ["muted-foreground", "background"],
  ["muted-foreground", "card"],
  ["primary-text", "background"],
  ["primary-text", "card"],
  ["destructive-text", "background"],
  ["destructive-text", "card"],
  ["success-text", "background"],
  ["success-text", "card"],
  ["warning-text", "background"],
  ["warning-text", "card"],
  ["info-text", "background"],
  ["info-text", "card"],
];

const css = readFileSync(resolve(RAIZ, "src/index.css"), "utf-8");
const temas = lerTemas(css);

describe("contraste dos temas (WCAG AA)", () => {
  it("cobre os 12 temas do produto", () => {
    expect([...temas.keys()].sort()).toEqual([
      "dark/blue",
      "dark/gold",
      "dark/green",
      "dark/orange",
      "dark/purple",
      "dark/red",
      "light/blue",
      "light/gold",
      "light/green",
      "light/orange",
      "light/purple",
      "light/red",
    ]);
  });

  it("mantem todo par texto/fundo em pelo menos 4,5:1", () => {
    const reprovados: string[] = [];
    for (const [tema, tokens] of temas) {
      for (const [fg, bg] of PARES) {
        const corTexto = tokens.get(fg) ?? tokens.get(fg.replace("-text", ""));
        const corFundo = tokens.get(bg);
        if (!corTexto || !corFundo) continue;
        const razao = contraste(corTexto, corFundo);
        if (razao < 4.5) reprovados.push(`${tema}: ${fg} sobre ${bg} = ${razao.toFixed(2)}:1`);
      }
    }
    expect(reprovados).toEqual([]);
  });
});