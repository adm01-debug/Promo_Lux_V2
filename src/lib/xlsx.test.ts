import { describe, expect, it } from "vitest";
import { crc32, gerarXlsx, gerarXlsxBytes, nomeAbaValido } from "./xlsx";
import { agruparPorSoma, nomeArquivoAnalytics, porSetor, soma } from "./exportAnalyticsXLSX";

const texto = (bytes: Uint8Array) => new TextDecoder("utf-8").decode(bytes);

describe("gerador de xlsx", () => {
  it("calcula CRC-32 do vetor de teste conhecido", () => {
    expect(crc32(new TextEncoder().encode("123456789"))).toBe(0xcbf43926);
  });

  it("produz um ZIP valido com assinaturas de inicio e fim", () => {
    const bytes = gerarXlsxBytes([{ nome: "Resumo", linhas: [["Métrica", "Valor"], ["Empresas", 12]] }]);
    expect(texto(bytes.slice(0, 4))).toBe("PK\u0003\u0004");
    expect(texto(bytes.slice(-22, -18))).toBe("PK\u0005\u0006");
    expect(bytes.length).toBeGreaterThan(200);
  });

  it("registra todas as abas no workbook", () => {
    const bytes = gerarXlsxBytes([
      { nome: "Resumo", linhas: [["a"]] },
      { nome: "Funil", linhas: [["b"]] },
    ]);
    const bruto = texto(bytes);
    expect(bruto).toContain('name="Resumo"');
    expect(bruto).toContain('name="Funil"');
    expect(bruto).toContain("xl/worksheets/sheet2.xml");
  });

  it("grava numero como valor e texto como inlineStr escapado", () => {
    const bytes = gerarXlsxBytes([{ nome: "Dados", linhas: [["Titulo"], ["<A&B>", 42]] }]);
    const bruto = texto(bytes);
    expect(bruto).toContain("<v>42</v>");
    expect(bruto).toContain("&lt;A&amp;B&gt;");
  });

  it("desambigua abas com o mesmo nome", () => {
    const bytes = gerarXlsxBytes([
      { nome: "Dados", linhas: [["a"]] },
      { nome: "Dados", linhas: [["b"]] },
    ]);
    const bruto = texto(bytes);
    expect(bruto).toContain('name="Dados"');
    expect(bruto).toContain('name="Dados (2)"');
  });

  it("devolve Blob com o mime type do Excel", () => {
    const blob = gerarXlsx([{ nome: "Resumo", linhas: [["a"]] }]);
    expect(blob.type).toBe("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
  });
});

describe("nome de aba", () => {
  it("remove caracteres proibidos e corta em 31", () => {
    expect(nomeAbaValido("Setor/Vendas:2026", 0)).toBe("Setor Vendas 2026");
    expect(nomeAbaValido("a".repeat(40), 0)).toHaveLength(31);
  });

  it("usa nome padrao quando sobra vazio", () => {
    expect(nomeAbaValido("   ", 2)).toBe("Planilha 3");
  });
});

describe("agregacoes do relatorio", () => {
  it("soma ignorando nulos", () => {
    expect(soma([{ v: 3 }, { v: null }, {}], "v")).toBe(3);
  });

  it("agrupa por chave somando o campo", () => {
    const grupos = agruparPorSoma(
      [
        { status: "completed", results_count: 10 },
        { status: "completed", results_count: 5 },
        { status: "failed", results_count: 1 },
        { status: null, results_count: 2 },
      ],
      "status",
      "results_count",
    );
    expect(grupos).toEqual([
      { chave: "completed", total: 15, quantidade: 2 },
      { chave: "Não informado", total: 2, quantidade: 1 },
      { chave: "failed", total: 1, quantidade: 1 },
    ]);
  });

  it("agrupa empresas por setor com score medio", () => {
    const linhas = porSetor([
      { sector: "Varejo", ipc_score: 80, enriched: true },
      { sector: "Varejo", ipc_score: 70, enriched: false },
      { sector: null, ipc_score: 0, enriched: false },
    ]);
    expect(linhas[0]).toEqual(["Setor", "Empresas", "Score médio"]);
    expect(linhas[1]).toEqual(["Varejo", 2, 75]);
    expect(linhas[2]).toEqual(["Não informado", 1, "—"]);
  });

  it("nomeia o arquivo com a data ISO", () => {
    expect(nomeArquivoAnalytics(new Date("2026-12-13T15:00:00Z"))).toBe("lux-analytics-2026-12-13.xlsx");
  });
});