import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

/**
 * A-094 / E091 — guarda contra regressão.
 *
 * O levantamento mostrou vários botões que apagavam dado no primeiro clique.
 * Em vez de confiar na leitura de cada tela, este teste varre o código e
 * reprova o padrão: um `mutate` chamado direto no `onClick` de um botão cujo
 * rótulo acessível começa por um verbo destrutivo (remover, excluir, apagar,
 * deletar, expurgar, revogar, limpar).
 *
 * A regra é por verbo, não por palavra solta, exatamente porque palavra solta
 * gera falso positivo: "Reconectar" contém "conectar", "Revogar"/"Reativar"
 * dividem o mesmo botão, e "Excluído em 20/12" é texto de lista, não rótulo.
 *
 * Falso negativo é aceitável (não pega handler guardado em constante). O que
 * não pode é um botão "Remover"/"Excluir" apagar no primeiro clique.
 */

const RAIZ = join(process.cwd(), "src", "components", "lux");

const VERBO_DESTRUTIVO =
  /^\s*(remover|excluir|apagar|deletar|expurgar|revogar|limpar)\b/i;

const arquivosTsx = (pasta: string): string[] =>
  readdirSync(pasta).flatMap((nome) => {
    const caminho = join(pasta, nome);
    if (statSync(caminho).isDirectory()) {
      return nome === "__tests__" ? [] : arquivosTsx(caminho);
    }
    return nome.endsWith(".tsx") ? [caminho] : [];
  });

const PADRAO_MUTATE_DIRETO =
  /onClick=\{\(\)\s*=>\s*[A-Za-z_$][\w$]*\.mutate\(/g;

/** Texto que a pessoa lê (rótulo visível, aria-label ou title) do botão. */
const rotuloDoBotao = (bruto: string, indice: number): string => {
  const abre = Math.max(
    bruto.lastIndexOf("<Button", indice),
    bruto.lastIndexOf("<button", indice),
  );
  if (abre < 0) return "";
  const fecha = bruto.indexOf(">", bruto.indexOf("onClick", abre));
  const inicioConteudo = fecha >= 0 ? fecha + 1 : indice;
  const fim = bruto.indexOf("</", inicioConteudo);
  const conteudo = bruto.slice(inicioConteudo, fim >= 0 ? fim : indice + 300);
  const atributos = bruto.slice(abre, inicioConteudo);
  const aria = /aria-label=\{?["`]([^"`]+)["`]/.exec(atributos)?.[1] ?? "";
  const titulo = /title=\{?["`]([^"`]+)["`]/.exec(atributos)?.[1] ?? "";
  // `<Trash2 /> Limpar` → tira as tags e sobra o texto.
  return `${aria} ${titulo} ${conteudo.replace(/<[^>]*>/g, " ")}`
    .replace(/\s+/g, " ")
    .trim();
};

describe("ação destrutiva não dispara mutação direto no clique (A-094 / E091)", () => {
  it("nenhum botão Remover/Excluir/Apagar chama mutate sem confirmação", () => {
    const infratores: string[] = [];

    for (const arquivo of arquivosTsx(RAIZ)) {
      const bruto = readFileSync(arquivo, "utf8");
      for (const achado of bruto.matchAll(PADRAO_MUTATE_DIRETO)) {
        const indice = achado.index ?? 0;
        if (!VERBO_DESTRUTIVO.test(rotuloDoBotao(bruto, indice))) continue;
        const linha = bruto.slice(0, indice).split("\n").length;
        infratores.push(`${arquivo.replace(process.cwd() + "/", "")}:${linha}`);
      }
    }

    expect(infratores).toEqual([]);
  });
});
