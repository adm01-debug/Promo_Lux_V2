import { describe, it, expect } from "vitest";
import {
  lerTextoComTeto,
  TETO_HTML_BYTES,
  TETO_RESPOSTA_BYTES,
} from "../leitura-com-teto.ts";

function respostaComFluxo(pedacos: Uint8Array[]): Response {
  const fluxo = new ReadableStream<Uint8Array>({
    start(controlador) {
      for (const p of pedacos) controlador.enqueue(p);
      controlador.close();
    },
  });
  return new Response(fluxo);
}

/** Fluxo sem fim: o que derruba a função se ninguém puser teto. */
function respostaSemFim(): { resp: Response; lidos: () => number } {
  let enviados = 0;
  const bloco = new Uint8Array(64_000).fill(97); // 'a'
  const fluxo = new ReadableStream<Uint8Array>({
    pull(controlador) {
      enviados += bloco.byteLength;
      controlador.enqueue(bloco.slice());
    },
  });
  return { resp: new Response(fluxo), lidos: () => enviados };
}

describe("lerTextoComTeto (A-029)", () => {
  it("lê o corpo inteiro quando cabe no teto", async () => {
    const r = await lerTextoComTeto(
      respostaComFluxo([new TextEncoder().encode("<html>ok</html>")]),
      1000,
    );
    expect(r.texto).toBe("<html>ok</html>");
    expect(r.truncado).toBe(false);
    expect(r.bytes).toBe(15);
  });

  it("corta no teto e avisa que truncou", async () => {
    const r = await lerTextoComTeto(
      respostaComFluxo([new TextEncoder().encode("abcdefghij")]),
      4,
    );
    expect(r.texto).toBe("abcd");
    expect(r.truncado).toBe(true);
    expect(r.bytes).toBe(4);
  });

  it("para de ler um fluxo sem fim em vez de encher a memória", async () => {
    const { resp, lidos } = respostaSemFim();
    const r = await lerTextoComTeto(resp, 200_000);
    expect(r.truncado).toBe(true);
    expect(r.bytes).toBe(200_000);
    // Sem teto, este fluxo nunca termina; aqui o que foi puxado da rede fica na
    // ordem do teto, não em gigabytes.
    expect(lidos()).toBeLessThanOrEqual(400_000);
  });

  it("não corta caractere de vários bytes no meio", async () => {
    const texto = "açúcar é doce";
    const bruto = new TextEncoder().encode(texto);
    // Entrega byte a byte: sem decodificação contínua sairia "a\uFFFD\uFFFDucar".
    const r = await lerTextoComTeto(
      respostaComFluxo([...bruto].map((b) => new Uint8Array([b]))),
      1000,
    );
    expect(r.texto).toBe(texto);
  });

  it("devolve vazio sem estourar quando o teto é zero", async () => {
    const r = await lerTextoComTeto(respostaComFluxo([new Uint8Array([1, 2, 3])]), 0);
    expect(r).toEqual({ texto: "", truncado: true, bytes: 0, falhou: false });
  });

  it("marca `falhou` quando o fluxo cai no meio", async () => {
    let puxadas = 0;
    const fluxo = new ReadableStream<Uint8Array>({
      pull(controlador) {
        if (puxadas++ === 0) controlador.enqueue(new TextEncoder().encode("abc"));
        else controlador.error(new Error("conexao caiu"));
      },
    });
    const r = await lerTextoComTeto(new Response(fluxo), 1000);
    expect(r).toEqual({ texto: "abc", truncado: false, bytes: 3, falhou: true });
  });

  it("os tetos são os que as edges usam", () => {
    expect(TETO_HTML_BYTES).toBe(2_000_000);
    expect(TETO_RESPOSTA_BYTES).toBe(64_000);
  });
});
