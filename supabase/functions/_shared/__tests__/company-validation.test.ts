import { describe, expect, it } from "vitest";
import {
  isValidCnpj,
  normalizeCnpj,
  validateCompanyPayload,
} from "../company-validation.ts";

describe("normalizeCnpj", () => {
  it("remove pontuacao", () => {
    expect(normalizeCnpj("11.222.333/0001-81")).toBe("11222333000181");
  });
  it("tolera valor nulo vindo de payload JSON", () => {
    expect(normalizeCnpj(null as unknown as string)).toBe("");
  });
});

describe("isValidCnpj", () => {
  it("aceita CNPJ real com e sem pontuacao", () => {
    expect(isValidCnpj("11.222.333/0001-81")).toBe(true);
    expect(isValidCnpj("11222333000181")).toBe(true);
  });
  it("recusa digito verificador errado", () => {
    expect(isValidCnpj("11222333000182")).toBe(false);
  });
  it("recusa sequencia repetida e tamanho errado", () => {
    expect(isValidCnpj("11111111111111")).toBe(false);
    expect(isValidCnpj("1122233300018")).toBe(false);
  });
});

describe("validateCompanyPayload", () => {
  it("aceita payload parcial sem erro", () => {
    expect(validateCompanyPayload({})).toEqual([]);
    expect(validateCompanyPayload({ description: "qualquer coisa" })).toEqual(
      [],
    );
  });

  it("recusa cnpj invalido", () => {
    expect(validateCompanyPayload({ cnpj: "11222333000182" })).toHaveLength(1);
  });

  it("aceita cnpj valido com pontuacao e cnpj vazio", () => {
    expect(validateCompanyPayload({ cnpj: "11.222.333/0001-81" })).toEqual([]);
    expect(validateCompanyPayload({ cnpj: "" })).toEqual([]);
  });

  it("recusa email malformado", () => {
    expect(validateCompanyPayload({ email: "sem-arroba" })).toHaveLength(1);
    expect(validateCompanyPayload({ email: "a@b.co" })).toEqual([]);
  });

  it("recusa website e linkedin sem http", () => {
    expect(validateCompanyPayload({ website: "www.exemplo.com" })).toHaveLength(
      1,
    );
    expect(validateCompanyPayload({ website: "https://exemplo.com" })).toEqual(
      [],
    );
    expect(
      validateCompanyPayload({ linkedin_url: "exemplo.com/x" }),
    ).toHaveLength(1);
  });

  it("aceita instagram como URL ou @perfil", () => {
    expect(validateCompanyPayload({ instagram_url: "@empresa" })).toEqual([]);
    expect(
      validateCompanyPayload({
        instagram_url: "https://instagram.com/empresa",
      }),
    ).toEqual([]);
    expect(
      validateCompanyPayload({ instagram_url: "com espaço" }),
    ).toHaveLength(1);
  });

  it("recusa name vazio mas aceita PATCH sem name", () => {
    expect(validateCompanyPayload({ name: "   " })).toHaveLength(1);
    expect(validateCompanyPayload({ name: "ACME" })).toEqual([]);
    expect(validateCompanyPayload({ email: "a@b.co" })).toEqual([]);
  });
});
