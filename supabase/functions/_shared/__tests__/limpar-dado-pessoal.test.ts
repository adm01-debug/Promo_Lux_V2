import { assertEquals, assertStringIncludes } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { describe, it } from "https://deno.land/std@0.224.0/testing/bdd.ts";
import { limparDadoPessoal, limparDadoPessoalProfundo } from "../limpar-dado-pessoal.ts";

describe("limparDadoPessoal (E178)", () => {
  it("mascara e-mail preservando o dominio", () => {
    const saida = limparDadoPessoal("erro ao contatar fulano@empresa.com");
    assertEquals(saida.includes("fulano@empresa.com"), false);
    assertStringIncludes(saida, "@e***.com");
    assertStringIncludes(saida, "erro ao contatar");
  });

  it("mascara telefone com DDD mantendo o DDD", () => {
    const saida = limparDadoPessoal("ligar para (41) 99999-0000 agora");
    assertEquals(saida.includes("99999-0000"), false);
    assertStringIncludes(saida, "(41) 9****-****");
  });

  it("mascara telefone sem formatacao", () => {
    const saida = limparDadoPessoal("tel 41999990000 invalido");
    assertEquals(saida.includes("41999990000"), false);
  });

  it("mascara CPF e CNPJ preservando os digitos verificadores", () => {
    const cpf = limparDadoPessoal("doc 123.456.789-09 recusado");
    assertEquals(cpf.includes("123.456.789"), false);
    assertStringIncludes(cpf, "***.***.***-09");

    const cnpj = limparDadoPessoal("doc 12.345.678/0001-90 recusado");
    assertEquals(cnpj.includes("12.345.678"), false);
    assertStringIncludes(cnpj, "***.***.***/****-90");
  });

  it("mascara token e segredo", () => {
    const saida = limparDadoPessoal("Authorization: Bearer abcdefgh12345678 recusado");
    assertEquals(saida.includes("abcdefgh12345678"), false);
    assertStringIncludes(saida, "Bearer:***");

    const chave = limparDadoPessoal("apikey=sbp_1234567890abcdef falhou");
    assertEquals(chave.includes("sbp_1234567890abcdef"), false);
  });

  it("nao mexe em texto curto nem em mensagem tecnica sem dado pessoal", () => {
    assertEquals(limparDadoPessoal("timeout"), "timeout");
    const tecnico = "relation public.lusha_contacts does not exist";
    assertEquals(limparDadoPessoal(tecnico), tecnico);
  });

  it("limpa objeto raso sem perder as chaves", () => {
    const saida = limparDadoPessoalProfundo({
      mensagem: "falha com fulano@empresa.com",
      codigo: "23505",
      lista: ["(41) 99999-0000"],
    }) as Record<string, unknown>;
    assertEquals(String(saida.mensagem).includes("fulano@empresa.com"), false);
    assertEquals(saida.codigo, "23505");
    assertEquals(String((saida.lista as string[])[0]).includes("99999-0000"), false);
  });
});