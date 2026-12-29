// E088 / I05-S1: as duas funções (sob demanda e fila) precisam falar com o
// CNPJá do mesmo jeito. Estes casos fixam o contrato do cliente único.
import { describe, expect, it, vi } from "vitest";
import {
  cabecalhosDoCnpja,
  consultarCnpja,
  ehNaoEncontrado,
  urlDoCnpja,
  valeRepetir,
} from "../cnpja-client";

function resposta(status: number, corpo = "{}") {
  return new Response(corpo, { status });
}

describe("cnpja-client", () => {
  it("usa a base aberta sem chave e a autenticada com chave", () => {
    expect(urlDoCnpja("12345678000199", false)).toBe("https://open.cnpja.com/office/12345678000199");
    expect(urlDoCnpja("12345678000199", true)).toBe("https://api.cnpja.com/office/12345678000199");
  });

  it("só manda Authorization quando há chave", () => {
    expect(cabecalhosDoCnpja(false)).toEqual({ Accept: "application/json" });
    expect(cabecalhosDoCnpja(true, "chave")).toEqual({ Authorization: "chave", Accept: "application/json" });
    // comChave sem valor não pode gerar cabeçalho vazio
    expect(cabecalhosDoCnpja(true, null)).toEqual({ Accept: "application/json" });
  });

  it("devolve o status e o corpo do CNPJá", async () => {
    const buscar = vi.fn().mockResolvedValue(resposta(200, '{"taxId":"12345678000199"}'));
    const r = await consultarCnpja("12345678000199", { buscar });
    expect(r).toMatchObject({ respondeu: true, status: 200, transiente: false, erro: null });
    expect(r.corpo).toContain("taxId");
    expect(buscar).toHaveBeenCalledOnce();
  });

  it("marca 404 como não encontrado e sem repetição", async () => {
    const r = await consultarCnpja("1", { buscar: vi.fn().mockResolvedValue(resposta(404)) });
    expect(ehNaoEncontrado(r.status)).toBe(true);
    expect(r.transiente).toBe(false);
    expect(r.erro).toBeNull();
  });

  it("marca 429 e 5xx como repetíveis", async () => {
    for (const status of [429, 500, 503]) {
      const r = await consultarCnpja("1", { buscar: vi.fn().mockResolvedValue(resposta(status)) });
      expect(valeRepetir(r.status)).toBe(true);
      expect(r.transiente).toBe(true);
      expect(r.erro).toBe(`cnpja_${status}`);
    }
  });

  it("prazo estourado não lança: vira falha repetível", async () => {
    const buscar = vi.fn().mockRejectedValue(Object.assign(new Error("aborted"), { name: "AbortError" }));
    const r = await consultarCnpja("1", { buscar });
    expect(r).toMatchObject({ respondeu: false, status: 0, transiente: true, erro: "cnpja_timeout" });
  });

  it("falha de rede também não lança", async () => {
    const buscar = vi.fn().mockRejectedValue(new Error("dns"));
    const r = await consultarCnpja("1", { buscar });
    expect(r.respondeu).toBe(false);
    expect(r.transiente).toBe(true);
    expect(r.erro).toBe("dns");
  });
});
