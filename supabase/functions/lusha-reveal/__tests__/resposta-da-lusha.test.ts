import { describe, expect, it } from "vitest";
import {
  type LushaRevealResponse,
  mapearContatosRevelados,
  totalRevelado,
} from "../resposta-da-lusha";

/**
 * A-134: "Revelação Lusha sem teste de contrato com o fornecedor. Há teste que
 * lê o código-fonte da validação; nada testa o formato de resposta do
 * fornecedor."
 *
 * Estes testes usam respostas no formato real da Lusha V2 Person (200 com
 * campos faltando, contato que volta só com `error`, `doNotCall` ausente) e
 * exercitam o mapeamento de verdade — nada de ler `index.ts` por string.
 *
 * Por que importa: a revelação já gastou crédito pago quando esta conversão
 * roda. Um campo que vire `undefined` ou uma exceção aqui transforma crédito
 * cobrado em erro 500 para o usuário, sem jeito de reaver.
 */
describe("contrato da resposta da Lusha (V2 Person)", () => {
  it("mapeia a resposta completa de um decisor", () => {
    const resposta: LushaRevealResponse = {
      requestId: "req-77",
      creditsCharged: 2,
      contacts: {
        "ct-1": {
          data: {
            firstName: "Ana",
            lastName: "Souza",
            fullName: "Ana Souza",
            jobTitle: "Diretora de Compras",
            emailAddresses: [
              { email: "ana@acme.com.br", type: "work" },
              { email: "ana.souza@gmail.com", type: "personal" },
            ],
            phoneNumbers: [{ number: "+5511999990000", type: "mobile", doNotCall: false }],
            company: { name: "Acme", domain: "acme.com.br", website: "https://acme.com.br" },
            socialLinks: { linkedin: "https://linkedin.com/in/anasouza" },
          },
        },
      },
    };

    expect(mapearContatosRevelados(resposta)).toEqual([
      {
        contactId: "ct-1",
        firstName: "Ana",
        lastName: "Souza",
        fullName: "Ana Souza",
        jobTitle: "Diretora de Compras",
        emailAddresses: [
          { email: "ana@acme.com.br", type: "work" },
          { email: "ana.souza@gmail.com", type: "personal" },
        ],
        phoneNumbers: [{ number: "+5511999990000", type: "mobile", doNotCall: false }],
        company: { name: "Acme", domain: "acme.com.br", website: "https://acme.com.br" },
        linkedin: "https://linkedin.com/in/anasouza",
      },
    ]);
  });

  it("contato com erro entra na lista só com o motivo, sem derrubar os outros", () => {
    const resposta: LushaRevealResponse = {
      contacts: {
        "ct-erro": { error: { message: "Contact not found", code: "not_found" } },
        "ct-ok": { data: { firstName: "Bruno" } },
      },
    };

    const revelados = mapearContatosRevelados(resposta);
    expect(revelados).toHaveLength(2);
    // Mensagem tem prioridade sobre o código.
    expect(revelados[0]).toEqual({ contactId: "ct-erro", error: "Contact not found" });
    expect(revelados[1].contactId).toBe("ct-ok");
    expect(revelados[1].error).toBeUndefined();
    expect(totalRevelado(revelados)).toBe(1);
  });

  it("erro só com código usa o código; erro vazio vira reveal_failed", () => {
    const revelados = mapearContatosRevelados({
      contacts: {
        "ct-1": { error: { code: "insufficient_credits" } },
        "ct-2": { error: {} },
        "ct-3": { error: { message: "" } },
      },
    });

    expect(revelados.map((r) => r.error)).toEqual([
      "insufficient_credits",
      "reveal_failed",
      "reveal_failed",
    ]);
    expect(totalRevelado(revelados)).toBe(0);
  });

  it("200 com campos faltando vira null e lista vazia, nunca undefined", () => {
    const [contato] = mapearContatosRevelados({ contacts: { "ct-9": { data: {} } } });

    expect(contato).toEqual({
      contactId: "ct-9",
      firstName: null,
      lastName: null,
      fullName: null,
      jobTitle: null,
      emailAddresses: [],
      phoneNumbers: [],
      company: null,
      linkedin: null,
    });
    // `fullName` vazio é null e não string em branco: senão a tela mostraria
    // um contato sem nome como se tivesse nome.
    expect(contato.fullName).not.toBe("");
  });

  it("sem fullName, monta o nome pelos pedaços que vieram", () => {
    const revelados = mapearContatosRevelados({
      contacts: {
        "ct-1": { data: { firstName: "Carla", lastName: "Dias" } },
        "ct-2": { data: { firstName: "Only" } },
        "ct-3": { data: { lastName: "Sobrenome" } },
      },
    });

    expect(revelados.map((r) => r.fullName)).toEqual(["Carla Dias", "Only", "Sobrenome"]);
  });

  it("doNotCall ausente fica null, não false", () => {
    const [contato] = mapearContatosRevelados({
      contacts: {
        "ct-1": {
          data: {
            phoneNumbers: [
              { number: "+5511888887777" },
              { number: "+5511777776666", doNotCall: true },
            ],
          },
        },
      },
    });

    // Ausência não é permissão: o painel não pode exibir "pode ligar" por um
    // campo que o fornecedor não mandou.
    expect(contato.phoneNumbers?.[0]).toEqual({
      number: "+5511888887777",
      type: null,
      doNotCall: null,
    });
    expect(contato.phoneNumbers?.[1].doNotCall).toBe(true);
  });

  it("company parcial preenche só o que veio; e-mail sem type fica null", () => {
    const [contato] = mapearContatosRevelados({
      contacts: {
        "ct-1": {
          data: {
            emailAddresses: [{ email: "sem-tipo@acme.com" }],
            company: { name: "Acme" },
          },
        },
      },
    });

    expect(contato.emailAddresses).toEqual([{ email: "sem-tipo@acme.com", type: null }]);
    expect(contato.company).toEqual({ name: "Acme", domain: null, website: null });
  });

  it("resposta sem contacts, vazia ou nula devolve lista vazia sem erro", () => {
    expect(mapearContatosRevelados({ requestId: "req-1" })).toEqual([]);
    expect(mapearContatosRevelados({ contacts: {} })).toEqual([]);
    expect(mapearContatosRevelados(null)).toEqual([]);
    expect(mapearContatosRevelados(undefined)).toEqual([]);
    expect(totalRevelado([])).toBe(0);
  });

  it("campo novo do fornecedor é ignorado em vez de quebrar a revelação", () => {
    const resposta = {
      contacts: {
        "ct-1": {
          data: {
            firstName: "Davi",
            // Campos que a Lusha pode passar a mandar sem avisar.
            department: "Suprimentos",
            emailAddresses: [{ email: "davi@acme.com", type: "work", verified: true }],
          },
        },
      },
      newTopLevelField: 123,
    } as unknown as LushaRevealResponse;

    const [contato] = mapearContatosRevelados(resposta);
    expect(contato.firstName).toBe("Davi");
    expect(contato.emailAddresses).toEqual([{ email: "davi@acme.com", type: "work" }]);
    expect(contato).not.toHaveProperty("department");
  });

  it("entrada nula dentro de contacts não derruba o mapeamento", () => {
    // Já apareceu em resposta real de provedor: a chave existe e o valor é null.
    const resposta = {
      contacts: { "ct-nulo": null, "ct-ok": { data: { firstName: "Eva" } } },
    } as unknown as LushaRevealResponse;

    const revelados = mapearContatosRevelados(resposta);
    expect(revelados).toHaveLength(2);
    expect(revelados[0].contactId).toBe("ct-nulo");
    expect(revelados[0].fullName).toBeNull();
    expect(revelados[1].firstName).toBe("Eva");
  });
});
