import { describe, expect, it } from "vitest";
import {
  gerarCandidatos,
  normalizarDominio,
  separarNome,
} from "../email-permutator.ts";

describe("normalizarDominio", () => {
  it("aceita as formas em que o dominio aparece na pratica", () => {
    for (const bruto of [
      "acme.com.br",
      "www.acme.com.br",
      "@acme.com.br",
      "https://acme.com.br",
      "https://acme.com.br/contato",
      "  ACME.COM.BR  ",
    ]) {
      expect(normalizarDominio(bruto)).toBe("acme.com.br");
    }
  });

  it("recusa o que nao e dominio valido", () => {
    for (const bruto of ["", "acme", "localhost", "192.168.0.1", "acme..com"]) {
      expect(normalizarDominio(bruto)).toBeNull();
    }
  });
});

describe("separarNome", () => {
  it("usa o primeiro e o ultimo nome util", () => {
    expect(separarNome("Maria Clara Souza Lima")).toEqual({
      nome: "maria",
      sobrenome: "lima",
      dominio: "",
    });
  });

  it("ignora particulas (de, da, dos)", () => {
    expect(separarNome("Joao da Silva")?.sobrenome).toBe("silva");
    expect(separarNome("Ana dos Santos")?.sobrenome).toBe("santos");
  });

  it("ignora sufixo (Junior, Filho, Neto)", () => {
    expect(separarNome("Pedro Alves Junior")?.sobrenome).toBe("alves");
    expect(separarNome("Carlos Pereira Filho")?.sobrenome).toBe("pereira");
  });

  it("recusa nome de uma palavra so", () => {
    expect(separarNome("Madonna")).toBeNull();
    expect(separarNome("  ")).toBeNull();
  });
});

describe("gerarCandidatos", () => {
  it("coloca nome.sobrenome primeiro", () => {
    const r = gerarCandidatos({
      nomeCompleto: "Maria Silva",
      dominio: "acme.com.br",
    });
    expect(r[0]).toBe("maria.silva@acme.com.br");
  });

  it("tira acento e caractere nao-alfabetico", () => {
    const r = gerarCandidatos({
      nomeCompleto: "João D'Ávila",
      dominio: "acme.com.br",
    });
    expect(r.every((e) => /^[a-z._-]+@acme\.com\.br$/.test(e))).toBe(true);
    expect(r).toContain("joao.davila@acme.com.br");
  });

  it("sem repeticao", () => {
    const r = gerarCandidatos({
      nomeCompleto: "Ana Ana",
      dominio: "acme.com.br",
    });
    expect(new Set(r).size).toBe(r.length);
  });

  it("respeita o maximo pedido", () => {
    const r = gerarCandidatos(
      { nomeCompleto: "Maria Silva", dominio: "acme.com.br" },
      { max: 3 },
    );
    expect(r).toHaveLength(3);
  });

  it("nunca passa de 6 por padrao", () => {
    const r = gerarCandidatos({
      nomeCompleto: "Maria Silva",
      dominio: "acme.com.br",
    });
    expect(r.length).toBeLessThanOrEqual(6);
  });

  it("sem nome, sem sobrenome ou sem dominio nao gera nada", () => {
    expect(
      gerarCandidatos({ nomeCompleto: "Maria Silva", dominio: null }),
    ).toEqual([]);
    expect(
      gerarCandidatos({ nomeCompleto: "Maria Silva", dominio: "" }),
    ).toEqual([]);
    expect(
      gerarCandidatos({
        nomeCompleto: "Maria Silva",
        dominio: "nao-e-dominio",
      }),
    ).toEqual([]);
    expect(
      gerarCandidatos({ nomeCompleto: "Madonna", dominio: "acme.com.br" }),
    ).toEqual([]);
    expect(
      gerarCandidatos({ nomeCompleto: null, dominio: "acme.com.br" }),
    ).toEqual([]);
  });

  it("local part com mais de 64 caracteres e descartado", () => {
    const nome = "a".repeat(70);
    const r = gerarCandidatos({
      nomeCompleto: `${nome} Silva`,
      dominio: "acme.com.br",
    });
    expect(r.every((e) => e.split("@")[0].length <= 64)).toBe(true);
  });
});
