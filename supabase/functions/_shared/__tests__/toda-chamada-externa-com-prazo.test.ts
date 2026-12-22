import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";

/**
 * GUARDA DE PRAZO EM CHAMADA EXTERNA (A-072).
 *
 * `fetch` sem `signal` espera para sempre. Quando o fornecedor fica lento, a
 * edge function trava ate o limite da plataforma, o ciclo seguinte do cron se
 * sobrepoe e a fila para. Os quatro pontos apontados pela auditoria ja foram
 * corrigidos um a um; esta guarda e o que faltava para nao voltarem.
 *
 * Duas formas aceitas: `fetchComPrazo(...)` (prazo por tipo de chamada) ou
 * `fetch(..., { signal })`.
 */
const raiz = path.resolve(__dirname, "../../");

function arquivosDeFuncao(): string[] {
  const achados: string[] = [];
  const andar = (dir: string) => {
    for (const nome of fs.readdirSync(dir)) {
      const completo = path.join(dir, nome);
      const info = fs.statSync(completo);
      if (info.isDirectory()) {
        if (nome === "__tests__" || nome === "node_modules") continue;
        andar(completo);
      } else if (nome.endsWith(".ts") && !nome.endsWith(".test.ts")) {
        achados.push(completo);
      }
    }
  };
  andar(raiz);
  return achados;
}

/**
 * `fetch()` citado em comentario nao e chamada. Em vez de tirar comentario do
 * texto todo (um cabecalho Accept com curinga no meio de uma string abriria um
 * bloco de comentario falso e comeria codigo de verdade), olha so a linha onde
 * o `fetch(` aparece.
 */
function emComentario(fonte: string, indice: number): boolean {
  const inicioDaLinha = fonte.lastIndexOf("\n", indice) + 1;
  const antes = fonte.slice(inicioDaLinha, indice);
  if (/(^|[^:])\/\//.test(antes)) return true;
  return /^\s*(\*|\/\*)/.test(antes);
}

/** Devolve o texto da chamada, do `fetch(` ate o parenteses que a fecha. */
function chamadaCompleta(fonte: string, inicio: number): string {
  let nivel = 0;
  for (let i = inicio; i < fonte.length; i++) {
    const c = fonte[i];
    if (c === "(") nivel++;
    else if (c === ")") {
      nivel--;
      if (nivel === 0) return fonte.slice(inicio, i + 1);
    }
  }
  return fonte.slice(inicio);
}

describe("toda chamada externa tem prazo (A-072)", () => {
  it("nenhum fetch de edge function fica sem signal nem sem fetchComPrazo", () => {
    const semPrazo: string[] = [];

    for (const arquivo of arquivosDeFuncao()) {
      const fonte = fs.readFileSync(arquivo, "utf8");
      const regex = /(?<![A-Za-z0-9_.])fetch\(/g;
      let m: RegExpExecArray | null;
      while ((m = regex.exec(fonte)) !== null) {
        if (emComentario(fonte, m.index)) continue;
        const chamada = chamadaCompleta(fonte, m.index);
        if (chamada.includes("signal")) continue;
        // `fetch(` de uma linha só, sem opções: também não tem prazo.
        const linha = fonte.slice(0, m.index).split("\n").length;
        semPrazo.push(`${path.relative(raiz, arquivo)}:${linha}`);
      }
    }

    expect(semPrazo).toEqual([]);
  });

  it("o scanner enxerga mesmo um fetch sem prazo (prova do proprio teste)", () => {
    const exemplo = 'const r = await fetch(url, { method: "POST" });';
    const i = exemplo.indexOf("fetch(");
    expect(chamadaCompleta(exemplo, i)).toBe('fetch(url, { method: "POST" })');
    expect(chamadaCompleta(exemplo, i).includes("signal")).toBe(false);
  });
});
