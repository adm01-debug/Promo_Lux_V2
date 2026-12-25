import { describe, it, expect } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";

/**
 * E090 / A-092 — guarda de acessibilidade.
 *
 * Botão que mostra só um ícone não tem texto para o leitor de tela. Sem
 * `aria-label` (ou `title`), ele vira um botão anônimo. Este teste varre os
 * componentes e reprova qualquer `<Button size="icon">` ou `<button>` sem
 * nenhuma dessas duas saídas.
 */

// Um "nome" pode estar no próprio elemento ou vir por espalhamento de props
// (`{...props}`), caso em que o chamador é responsável por passá-lo.
const TEM_NOME = /(?:aria-label|ariaLabel|title)\s*=|\{\.\.\./;

function atributosDe(
  src: string,
  inicioTag: number,
): { attrs: string; fim: number } | null {
  let i = inicioTag + 1;
  let chaves = 0;
  let aspas: string | null = null;
  while (i < src.length) {
    const c = src[i];
    if (aspas) {
      if (c === aspas) aspas = null;
    } else if (c === '"' || c === "`" || c === "'") {
      aspas = c;
    } else if (c === "{") {
      chaves += 1;
    } else if (c === "}") {
      chaves -= 1;
    } else if (c === ">" && chaves === 0) {
      return { attrs: src.slice(inicioTag + 1, i), fim: i };
    }
    i += 1;
  }
  return null;
}

function arquivos(base: string, saida: string[] = []): string[] {
  for (const nome of readdirSync(base)) {
    const caminho = join(base, nome);
    if (statSync(caminho).isDirectory()) {
      if (nome === "__tests__" || nome === "node_modules") continue;
      arquivos(caminho, saida);
    } else if (nome.endsWith(".tsx")) {
      saida.push(caminho);
    }
  }
  return saida;
}

const RAIZ = join(process.cwd(), "src");

// Marcadores que não são texto visível para o usuário.
const NAO_E_TEXTO =
  /\b(?:className|key|type|href|target|rel|onClick|onKeyDown|disabled|style|value|name|placeholder)=|aria-|<[A-Z][A-Za-z0-9]*\s*\/?>/g;

/** Elemento sem nenhum texto renderizado visível nem texto em expressão JSX. */
const ehSoIcone = (corpo: string) => {
  const semAtributos = corpo.replace(NAO_E_TEXTO, " ");
  const semTags = semAtributos.replace(/<[^>]*>/g, " ");
  // Texto solto (`{c}`, `{h}`, `{n}`, `{p}`) conta como rótulo.
  if (/\{[^}]*\}/.test(semTags)) return false;
  // Texto literal precisa de pelo menos 2 letras ou 1 dígito para contar como rótulo.
  return !/[A-Za-zÀ-ÿ]{2,}|\d/.test(semTags);
};

function infracoes(): string[] {
  const achados: string[] = [];
  for (const arquivo of arquivos(RAIZ)) {
    const src = readFileSync(arquivo, "utf8");
    const rel = relative(process.cwd(), arquivo).replace(/\\/g, "/");

    // <Button size="icon"> — componente do design system
    let pos = src.indexOf("<Button");
    while (pos >= 0) {
      const tag = atributosDe(src, pos);
      if (!tag) break;
      const { attrs, fim } = tag;
      pos = src.indexOf("<Button", fim);
      if (!/size=["']icon["']/.test(attrs)) continue;
      if (TEM_NOME.test(attrs)) continue;
      achados.push(
        `${rel}:${src.slice(0, fim).split("\n").length} <Button size="icon"> sem aria-label`,
      );
    }

    // <button> nativo cujo conteúdo é só ícone
    pos = src.indexOf("<button");
    while (pos >= 0) {
      const tag = atributosDe(src, pos);
      if (!tag) break;
      const { attrs, fim } = tag;
      const fechamento = src.indexOf("</button>", fim);
      if (fechamento < 0) {
        pos = src.indexOf("<button", fim);
        continue;
      }
      const corpo = src.slice(fim + 1, fechamento);
      pos = src.indexOf("<button", fechamento);
      if (!ehSoIcone(corpo)) continue;
      if (TEM_NOME.test(attrs)) continue;
      achados.push(
        `${rel}:${src.slice(0, fim).split("\n").length} <button> só-ícone sem aria-label`,
      );
    }
  }
  return achados;
}

describe("E090 — botão só-ícone tem nome acessível", () => {
  it("nenhum botão de ícone fica sem aria-label ou title", () => {
    const achados = infracoes();
    expect(
      achados,
      `Botões sem nome acessível:\n${achados.join("\n")}`,
    ).toEqual([]);
  });
});
