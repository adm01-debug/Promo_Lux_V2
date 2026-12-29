import { describe, expect, it } from "vitest";
import {
  limparDadoPessoal,
  limparDadoPessoalProfundo,
  mascararDocumento,
  mascararEmail,
  mascararTelefone,
  mascararToken,
} from "../dado-pessoal.ts";

describe("mascararEmail", () => {
  it("mascara o caso do checklist", () => {
    expect(limparDadoPessoal("fulano@empresa.com")).toBe("f***@e***.com");
  });

  it("mantem o TLD composto", () => {
    expect(mascararEmail("joao.silva@algo.com.br")).toBe("j***@a***.com.br");
  });

  it("mascara mais de um e-mail na mesma mensagem", () => {
    expect(mascararEmail("de a@b.com para c@d.org")).toBe("de a***@b***.com para c***@d***.org");
  });

  it("nao mexe em texto sem e-mail", () => {
    expect(mascararEmail("timeout na conexao")).toBe("timeout na conexao");
  });
});

describe("mascararTelefone", () => {
  it("mascara o caso do checklist e guarda os 4 ultimos", () => {
    const saida = mascararTelefone("(41) 99999-0000");
    expect(saida).toContain("0000");
    expect(saida).not.toContain("99999");
    expect(saida).not.toContain("41)");
  });

  it("mascara telefone fixo", () => {
    const saida = mascararTelefone("(41) 3333-4444");
    expect(saida).toContain("4444");
    expect(saida).not.toContain("3333");
  });

  it("mascara numero com +55", () => {
    const saida = mascararTelefone("+55 41 99999-0000");
    expect(saida).toContain("0000");
    expect(saida).not.toContain("99999");
  });

  it("nao mexe em ano nem valor curto", () => {
    expect(mascararTelefone("erro 1234 no passo 3")).toBe("erro 1234 no passo 3");
  });
});

describe("mascararDocumento", () => {
  it("mascara CPF guardando os 4 ultimos", () => {
    const saida = mascararDocumento("123.456.789-09");
    expect(saida.endsWith("8909")).toBe(true);
    expect(saida).not.toContain("456");
  });

  it("mascara CNPJ guardando os 4 ultimos", () => {
    const saida = mascararDocumento("11.222.333/0001-81");
    expect(saida.endsWith("0181")).toBe(true);
    expect(saida).not.toContain("222");
  });
});

describe("mascararToken", () => {
  it("apaga Bearer", () => {
    expect(mascararToken("Authorization: Bearer abc123def456")).toBe("Authorization: Bearer ***");
  });

  it("apaga JWT", () => {
    const jwt = "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.abcdefghijklmnop";
    expect(mascararToken(`token expirado ${jwt}`)).not.toContain("eyJhbGciOiJIUzI1NiJ9");
  });

  it("apaga chave secreta do Supabase", () => {
    expect(mascararToken("sb_secret_abcdefghijklmnopqrstuvwxyz")).toBe("***");
  });
});

describe("limparDadoPessoal", () => {
  it("limpa uma mensagem de erro que tem tudo", () => {
    const erro =
      "falha ao enviar para fulano@empresa.com tel (41) 99999-0000 Bearer abcdef1234567890";
    const limpo = limparDadoPessoal(erro);
    expect(limpo).not.toContain("fulano@empresa.com");
    expect(limpo).not.toContain("99999");
    expect(limpo).not.toContain("abcdef1234567890");
    expect(limpo).toContain("f***@e***.com");
    expect(limpo).toContain("0000");
  });

  it("string vazia continua vazia", () => {
    expect(limparDadoPessoal("")).toBe("");
  });
});

describe("limparDadoPessoalProfundo", () => {
  it("limpa strings dentro de objeto e array", () => {
    const extras = {
      msg: "enviado para fulano@empresa.com",
      contato: { email: "ciclano@outra.com", tel: "(41) 99999-0000" },
      lista: ["a@b.com", 42, true, null],
    };
    const limpo = limparDadoPessoalProfundo(extras);
    expect(JSON.stringify(limpo)).not.toContain("fulano@empresa.com");
    expect(JSON.stringify(limpo)).not.toContain("ciclano@outra.com");
    expect(JSON.stringify(limpo)).not.toContain("99999");
    expect(limpo.lista[1]).toBe(42);
    expect(limpo.lista[2]).toBe(true);
    expect(limpo.lista[3]).toBe(null);
  });

  it("ciclo nao estoura", () => {
    const a: Record<string, unknown> = { email: "a@b.com" };
    a.eu = a;
    const limpo = limparDadoPessoalProfundo(a);
    expect(limpo.eu).toBe("[ciclo]");
    expect(limpo.email).toBe("a***@b***.com");
  });
});