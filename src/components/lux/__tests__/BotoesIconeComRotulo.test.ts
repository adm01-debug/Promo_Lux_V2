import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import ts from "typescript";

const RAIZ = join(process.cwd(), "src", "components", "lux");

function arquivosTsx(dir: string): string[] {
  const saida: string[] = [];
  for (const nome of readdirSync(dir)) {
    const caminho = join(dir, nome);
    if (statSync(caminho).isDirectory()) {
      if (nome === "__tests__") continue;
      saida.push(...arquivosTsx(caminho));
    } else if (nome.endsWith(".tsx")) {
      saida.push(caminho);
    }
  }
  return saida;
}

function nomeAtributo(atributo: ts.JsxAttributeLike): string | undefined {
  return ts.isJsxAttribute(atributo) ? atributo.name.getText() : undefined;
}

describe("botoes de icone tem nome acessivel", () => {
  it("todo Button com size=icon declara aria-label ou title", () => {
    const semRotulo: string[] = [];
    for (const arquivo of arquivosTsx(RAIZ)) {
      const fonte = ts.createSourceFile(
        arquivo,
        readFileSync(arquivo, "utf-8"),
        ts.ScriptTarget.Latest,
        true,
        ts.ScriptKind.TSX,
      );
      const visitar = (no: ts.Node) => {
        if (ts.isJsxOpeningElement(no) || ts.isJsxSelfClosingElement(no)) {
          const tag = no.tagName.getText();
          const atributos = [...no.attributes.properties];
          const temIcone = atributos.some((a) => {
            if (!ts.isJsxAttribute(a)) return false;
            if (a.name.getText() !== "size") return false;
            const valor = a.initializer?.getText();
            return (
              valor === '"icon"' || valor === "{'icon'}" || valor === '{"icon"}'
            );
          });
          const temRotulo = atributos.some(
            (a) =>
              nomeAtributo(a) === "aria-label" || nomeAtributo(a) === "title",
          );
          if (
            (tag === "Button" || tag === "button") &&
            temIcone &&
            !temRotulo
          ) {
            const linha =
              fonte.getLineAndCharacterOfPosition(no.getStart()).line + 1;
            semRotulo.push(`${relative(process.cwd(), arquivo)}:${linha}`);
          }
        }
        ts.forEachChild(no, visitar);
      };
      visitar(fonte);
    }
    expect(semRotulo).toEqual([]);
  });
});
