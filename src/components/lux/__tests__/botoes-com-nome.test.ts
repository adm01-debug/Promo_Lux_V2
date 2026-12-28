// Etapa E090 / achado A-092: botao so-icone sem nome nao existe para quem usa
// leitor de tela — o anuncio vira "botao, botao, botao".
//
// A varredura le o fonte de todo `.tsx` de `src/` e procura elemento JSX com
// `size="icon"` (ou `className` com par `w-N h-N` e nada de largura automatica)
// que nao traga `aria-label`, `aria-labelledby`, `title` nem texto visivel.
//
// Casar texto JSX com regex e frageis de proposito: o que importa e achar o
// BOTAO e conferir se ALGUM nome acompanha o elemento. Quem prefere o roteiro
// `sr-only` tambem passa (`aria-label` nao e obrigatorio; `sr-only` conta).
//
// Botao com filho `<span className="sr-only">` passa. Botao dentro de
// componente que recebe o rotulo por prop (`{rotulo}`) passa, porque o texto
// nao esta vazio.
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";

const raiz = join(process.cwd(), "src");

function arquivosTsx(dir: string, saida: string[] = []): string[] {
  for (const entrada of readdirSync(dir)) {
    const caminho = join(dir, entrada);
    if (statSync(caminho).isDirectory()) {
      if (entrada === "__tests__") continue;
      arquivosTsx(caminho, saida);
    } else if (entrada.endsWith(".tsx")) {
      saida.push(caminho);
    }
  }
  return saida;
}

/** Devolve os trechos de abertura de `<Button ...>` que nao trazem nome. */
export function botoesDeIconeSemNome(fonte: string, arquivo: string): string[] {
  const achados: string[] = [];
  // Abre em <Button ou <button e fecha no proximo ">" que nao esteja dentro de
  // chaves ou de uma string.
  const re = /<(Button|button)(?=[\s>/])/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(fonte)) !== null) {
    let i = m.index + m[0].length;
    let profundidade = 0;
    let aspas: string | null = null;
    while (i < fonte.length) {
      const c = fonte[i];
      if (aspas) {
        if (c === aspas) aspas = null;
      } else if (c === '"' || c === "`") {
        aspas = c;
      } else if (c === "{") profundidade++;
      else if (c === "}") profundidade--;
      else if (c === ">" && profundidade === 0) break;
      i++;
    }
    const abertura = fonte.slice(m.index, i + 1);
    const autoFechado = abertura.endsWith("/>");

    const soIcone =
      /size=["']icon["']/.test(abertura) ||
      /size=\{["']icon["']\}/.test(abertura) ||
      (/className="[^"]*\b(?:w|h)-(?:3|4|3\.5|4\.5)\b[^"]*"/.test(abertura) &&
        !/w-(?:auto|full)\b/.test(abertura));

    if (!soIcone) continue;

    const temNome =
      /aria-label\s*=/.test(abertura) ||
      /aria-labelledby\s*=/.test(abertura) ||
      /\btitle\s*=/.test(abertura);

    // Conteudo entre a abertura e o fechamento correspondente.
    let corpo = "";
    if (!autoFechado) {
      const fecho = `</${m[1]}>`;
      const fim = fonte.indexOf(fecho, i + 1);
      corpo = fim === -1 ? "" : fonte.slice(i + 1, fim);
    }
    const textoVisivel = corpo
      .replace(/<[^>]*>/g, "")
      .replace(/\{[^}]*\}/g, (bloco) => (/^\{\s*\}\$/.test(bloco) ? "" : "x"))
      .replace(/\/\s*$/, "")
      .trim();

    if (!temNome && textoVisivel.length === 0) {
      const linha = fonte.slice(0, m.index).split("\n").length;
      achados.push(
        `${relative(process.cwd(), arquivo)}:${linha} ${abertura
          .replace(/\s+/g, " ")
          .slice(0, 120)}`,
      );
    }
  }
  return achados;
}

describe("E090 — botao so-icone precisa de nome acessivel", () => {
  it("nenhum botao so-icone fica sem aria-label, aria-labelledby ou texto", () => {
    const arquivos = arquivosTsx(raiz);
    expect(arquivos.length).toBeGreaterThan(100);
    const problemas = arquivos.flatMap((a) =>
      botoesDeIconeSemNome(readFileSync(a, "utf8"), a),
    );
    expect(problemas).toEqual([]);
  });

  it("a varredura acusa um botao so-icone sem nome (a guarda enxerga)", () => {
    const fonte = `export const X = () => (
  <Button size="icon" onClick={nada}>
    <X className="h-4 w-4" />
  </Button>
);`;
    expect(botoesDeIconeSemNome(fonte, "falso.tsx")).toHaveLength(1);
  });

  it("a varredura aceita aria-label e sr-only", () => {
    const comLabel = `<Button size="icon" aria-label="Fechar"><X /></Button>`;
    const comTexto = `<Button size="icon"><X /><span className="sr-only">Fechar</span></Button>`;
    expect(botoesDeIconeSemNome(comLabel, "a.tsx")).toEqual([]);
    expect(botoesDeIconeSemNome(comTexto, "b.tsx")).toEqual([]);
  });
});
