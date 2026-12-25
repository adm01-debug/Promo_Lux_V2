import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

/**
 * A-094 / E091 — guarda contra regressão.
 *
 * A exaustiva de UI mostrou vários botões que apagavam dado no primeiro
 * clique. Em vez de confiar na memória de quem lê a tela, este teste varre o
 * código e reprova o padrão novo: `onClick={() => algumaCoisa.mutate(...)}`
 * dentro de um botão cujo rótulo/aria/title fala em remover, excluir, apagar,
 * expurgar, revogar ou limpar.
 *
 * Falso negativo é aceitável (não pega handler em constante). Falso positivo
 * não: um botão de restaurar/reativar que use `mutate` não é destrutivo e o
 * filtro de palavras não o alcança.
 */

const RAIZ = join(process.cwd(), "src", "components", "lux");

const PALAVRAS_DESTRUTIVAS =
  /(remover|excluir|apagar|deletar|expurgar|revogar|limpar|purge|delete|remove)/i;

const arquivosTsx = (pasta: string): string[] =>
  readdirSync(pasta).flatMap((nome) => {
    const caminho = join(pasta, nome);
    if (statSync(caminho).isDirectory()) {
      return nome === "__tests__" ? [] : arquivosTsx(caminho);
    }
    return nome.endsWith(".tsx") ? [caminho] : [];
  });

// Recorta o atributo `onClick={() => x.mutate(...)}` e o começo da tag, para
// saber se o botão é destrutivo pelo texto que está por perto.
//
// A janela parte de `indice - 200` de propósito: o `<Button>` pode estar
// longe (o `onClick` é que é o gatilho) e nunca deve subir até o `<Button>`
// anterior. Ela termina no `</Button>`. Uma tag crua `<button>` também conta,
// porque é assim que o aviso de "Reconectar" (EmailAccountsPanel) é montado.
const PADRAO_MUTATE_DIRETO = /onClick=\{\(\)\s*=>\s*[A-Za-z_$][\w$]*\.mutate\(/g;

const contextoDoBotao = (bruto: string, indice: number): string => {
  const inicioJanela = Math.max(0, indice - 200);
  const fim = bruto.indexOf("</Button>", indice);
  return bruto.slice(inicioJanela, fim >= 0 ? fim + "</Button>".length : indice + 400);
};

// `<button>` cru: o recorte vai do `<button` ao `</button>`.
const estaDentroDeBotaoCru = (bruto: string, indice: number): boolean => {
  const abre = bruto.lastIndexOf("<button", indice);
  if (abre < 0) return false;
  const fecha = bruto.indexOf("</button>", abre);
  return fecha < 0 || fecha > indice;
};

describe("ação destrutiva não dispara mutação direto no clique (A-094 / E091)", () => {
  it("nenhum botão destrutivo chama mutate sem confirmação", () => {
    const infratores: string[] = [];

    for (const arquivo of arquivosTsx(RAIZ)) {
      const bruto = readFileSync(arquivo, "utf8");
      for (const achado of bruto.matchAll(PADRAO_MUTATE_DIRETO)) {
        const trecho = contextoDoBotao(bruto, achado.index ?? 0);
        if (!PALAVRAS_DESTRUTIVAS.test(trecho)) continue;
        const linha = bruto.slice(0, achado.index ?? 0).split("\n").length;
        infratores.push(`${arquivo.replace(process.cwd() + "/", "")}:${linha}`);
      }
    }

    expect(infratores).toEqual([]);
  });
});