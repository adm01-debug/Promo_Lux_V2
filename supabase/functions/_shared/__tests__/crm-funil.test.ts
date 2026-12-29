// ============================================================================
// _shared/__tests__/crm-funil.test.ts
// Funcoes puras do substituto proprio do Bitrix (dominio, telefone, LinkedIn).
// As chaves de dedup sao as mesmas do push externo: se mudarem aqui sem mudar
// la, o contato passa a ser duplicado a cada dossie.
// ============================================================================
import { assertEquals } from "jsr:@std/assert@1";
import {
  chaveLinkedin,
  digitosTelefone,
  dominioDoEmail,
  nomeDoDominio,
} from "../crm-funil.ts";

Deno.test("dominioDoEmail: dominio da empresa", () => {
  assertEquals(dominioDoEmail("joao@acme.com.br"), "acme.com.br");
  assertEquals(dominioDoEmail("  JOAO@WWW.Acme.com "), "acme.com");
});

Deno.test("dominioDoEmail: provedor gratuito nao identifica empresa", () => {
  assertEquals(dominioDoEmail("joao@gmail.com"), null);
  assertEquals(dominioDoEmail("maria@hotmail.com.br"), null);
});

Deno.test("dominioDoEmail: entrada invalida", () => {
  assertEquals(dominioDoEmail(null), null);
  assertEquals(dominioDoEmail(""), null);
  assertEquals(dominioDoEmail("sem-arroba"), null);
  assertEquals(dominioDoEmail("@acme.com"), null);
  assertEquals(dominioDoEmail("joao@localhost"), null);
});

Deno.test("digitosTelefone: sobrevive a formatacao", () => {
  assertEquals(digitosTelefone("+55 (11) 98765-4321"), "5511987654321");
  assertEquals(digitosTelefone("11 3333-4444"), "1133334444");
});

Deno.test("digitosTelefone: curto demais nao vale como chave", () => {
  assertEquals(digitosTelefone("1234"), null);
  assertEquals(digitosTelefone(null), null);
});

Deno.test("chaveLinkedin: normaliza protocolo, query e maiusculas", () => {
  assertEquals(
    chaveLinkedin(
      "https://www.linkedin.com/in/Joao-Silva/?originalSubdomain=br",
    ),
    "in/joao-silva",
  );
  assertEquals(chaveLinkedin("linkedin.com/in/maria#top"), "in/maria");
});

Deno.test("chaveLinkedin: url fora do linkedin nao gera chave", () => {
  assertEquals(chaveLinkedin("https://instagram.com/joao"), null);
  assertEquals(chaveLinkedin(null), null);
});

Deno.test("nomeDoDominio: legivel a partir do dominio", () => {
  assertEquals(nomeDoDominio("acme-corp.com.br"), "Acme Corp");
  assertEquals(nomeDoDominio("promobrindes.com.br"), "Promobrindes");
});
