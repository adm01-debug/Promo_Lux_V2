// Teste da interpolacao das variaveis de modelo de e-mail (GAPS C9).
import { describe, it, expect } from "vitest";
import { personalizarModelo, type DadosModelo } from "../template-campanha.ts";

const base: DadosModelo = {
  full_name: "Maria Souza Lima",
  email: "maria@empresa.com.br",
  empresa: "Logística Sul",
  segmento: "Transporte",
  cidade: "Curitiba, PR",
  cargo: "Diretora de Operações",
  remetente: "Equipe Promo",
};

describe("personalizarModelo", () => {
  it("troca todas as variaveis oferecidas pela tela de modelos", () => {
    const t = "Olá {{contato}}, vi que a {{empresa}} atua em {{segmento}} ({{cidade}}). " +
      "Como {{cargo}}, você receberia novidades de {{remetente}}?";
    expect(personalizarModelo(t, base)).toBe(
      "Olá Maria Souza Lima, vi que a Logística Sul atua em Transporte (Curitiba, PR). " +
        "Como Diretora de Operações, você receberia novidades de Equipe Promo?",
    );
  });

  it("mantem {{nome}} como primeiro nome e aceita espacos e maiusculas", () => {
    expect(personalizarModelo("Oi {{ nome }} / {{EMPRESA}}!", base)).toBe("Oi Maria / Logística Sul!");
  });

  it("variavel sem dado vira vazio, nunca o texto cru", () => {
    const semDados: DadosModelo = {
      ...base,
      full_name: null,
      empresa: null,
      segmento: null,
      cidade: null,
      cargo: null,
      remetente: null,
    };
    expect(personalizarModelo("{{empresa}}|{{contato}}|{{remetente}}", semDados)).toBe("||");
  });

  it("variavel desconhecida fica intacta", () => {
    expect(personalizarModelo("Olá {{empresa}}, valor {{desconto}}", base)).toBe(
      "Olá Logística Sul, valor {{desconto}}",
    );
  });

  it("nao entra em laco quando o valor contem outra variavel", () => {
    expect(personalizarModelo("{{empresa}}", { ...base, empresa: "{{empresa}} Ltda" })).toBe(
      "{{empresa}} Ltda",
    );
  });
});
