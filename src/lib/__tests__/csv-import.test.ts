import { describe, it, expect } from "vitest";
import {
  decodeCsv,
  detectDelimiter,
  normalizeHeader,
  parseCsv,
  suggestMapping,
} from "@/lib/csv-import";

const bytes = (...values: number[]) => new Uint8Array(values).buffer;

describe("csv-import", () => {
  it("lê arquivo do Excel com ';', BOM e cabeçalho 'Razão social'", () => {
    const rows = parseCsv(
      "\uFEFFRazão social;CNPJ;Cidade\r\nAcme, Ltda;11.222.333/0001-81;Santos\r\n",
    );
    expect(rows[1]).toEqual(["Acme, Ltda", "11.222.333/0001-81", "Santos"]);
    expect(suggestMapping(rows[0])).toEqual(["name", "cnpj", "location"]);
  });

  it.each([
    ["vírgula", "nome,cnpj\nAcme,1", ","],
    ["ponto e vírgula", "nome;cnpj\nAcme;1", ";"],
    ["tab", "nome\tcnpj\nAcme\t1", "\t"],
  ])("detecta %s", (_, text, delimiter) => {
    expect(detectDelimiter(text)).toBe(delimiter);
    expect(parseCsv(text)).toEqual([
      ["nome", "cnpj"],
      ["Acme", "1"],
    ]);
  });

  it("ignora separador entre aspas ao detectar", () => {
    expect(detectDelimiter('"Nome, fantasia, atual";CNPJ\n')).toBe(";");
  });

  it("mantém aspas escapadas e quebra de linha dentro do campo", () => {
    expect(parseCsv('nome;descricao\n"A ""B""";"x;\ny"')).toEqual([
      ["nome", "descricao"],
      ['A "B"', "x;\ny"],
    ]);
  });

  it("tira acento, caixa, espaço e hífen do cabeçalho", () => {
    expect(normalizeHeader(" Razão Social ")).toBe("razao_social");
    expect(
      suggestMapping(["E-mail", "FUNCIONÁRIOS", "Localização", "Descrição"]),
    ).toEqual(["email", "employees", "location", "description"]);
  });

  it("não sugere o mesmo campo duas vezes nem adivinha coluna desconhecida", () => {
    expect(suggestMapping(["Nome", "Empresa", "Vendedor"])).toEqual([
      null,
      "name",
      null,
    ]);
  });

  it("entre colunas do mesmo campo, fica com a última que tem dado", () => {
    expect(
      suggestMapping(["nome", "email", "empresa"], [["Joao", "j@x.com", "Acme"]]),
    ).toEqual([null, "email", "name"]);
    expect(
      suggestMapping(["empresa", "telefone", "fone"], [["Acme", "", "1199"]]),
    ).toEqual(["name", null, "phone"]);
    expect(
      suggestMapping(["cidade", "local"], [["Santos", ""]]),
    ).toEqual(["location", null]);
  });

  it("um byte ruim não transforma um arquivo UTF-8 em Windows-1252", () => {
    // "ã" válido em UTF-8 (C3 A3) seguido de um byte solto inválido (FF)
    expect(decodeCsv(bytes(0xc3, 0xa3, 0xff))).toBe("ã\uFFFD");
  });

  it("decodifica Windows-1252, UTF-8 e UTF-16", () => {
    expect(decodeCsv(bytes(0x52, 0x61, 0x7a, 0xe3, 0x6f))).toBe("Razão");
    expect(
      decodeCsv(bytes(0xef, 0xbb, 0xbf, 0x52, 0x61, 0x7a, 0xc3, 0xa3, 0x6f)),
    ).toBe("Razão");
    expect(decodeCsv(bytes(0xff, 0xfe, 0x41, 0x00, 0x09, 0x00))).toBe("A\t");
  });
});
