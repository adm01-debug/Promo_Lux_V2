import { describe, expect, it } from "vitest";
import {
  assinarCorpo,
  ehFormatoStream,
  formatarEventos,
  mimeDoFormato,
  type EventoAuditoria,
} from "../audit-stream-format.ts";

const EVENTO: EventoAuditoria = {
  id: "3f2504e0-4f89-11d3-9a0c-0305e82c3301",
  organization_id: "6ba7b810-9dad-11d1-80b4-00c04fd430c8",
  actor_id: "9c858901-8a57-4791-81fe-4c455b099bc9",
  action: "update",
  table_name: "companies",
  record_id: "1c4f0d0e-1e58-4c4b-9b7a-8e6a5c4d3b2a",
  old_data: { name: "Antes" },
  new_data: { name: "Depois" },
  metadata: null,
  created_at: "2026-12-14T12:00:00.000Z",
};

describe("formatarEventos", () => {
  it("devolve string vazia sem eventos", () => {
    expect(formatarEventos([], "ndjson")).toBe("");
    expect(formatarEventos([], "json")).toBe("");
    expect(formatarEventos([], "cef")).toBe("");
  });

  it("ndjson produz uma linha JSON por evento", () => {
    const saida = formatarEventos([EVENTO, { ...EVENTO, id: "outro", action: "insert" }], "ndjson");
    const linhas = saida.trim().split("\n");
    expect(linhas).toHaveLength(2);
    expect(JSON.parse(linhas[0]).action).toBe("update");
    expect(JSON.parse(linhas[1]).action).toBe("insert");
  });

  it("json produz array valido", () => {
    const saida = formatarEventos([EVENTO], "json");
    expect(Array.isArray(JSON.parse(saida))).toBe(true);
    expect(JSON.parse(saida)).toHaveLength(1);
  });

  it("cef mantem os 7 campos do cabecalho e as extensoes", () => {
    const linha = formatarEventos([EVENTO], "cef").trim();
    const partes = linha.split("|");
    expect(partes.slice(0, 7)).toEqual(["CEF:0", "Promo", "Lux", "1.0", "update", "update", "5"]);
    const ext = partes.slice(7).join("|");
    expect(ext).toContain("cs1Label=Table cs1=companies");
    expect(ext).toContain("cs2Label=Record cs2=");
    expect(ext).toContain("cs3Label=Org cs3=");
    expect(ext).toContain(`rt=${Date.parse(EVENTO.created_at)}`);
  });

  it("cef escapa pipe no nome da acao para nao desalinhar a linha", () => {
    const linha = formatarEventos([{ ...EVENTO, action: "update|deals" }], "cef").trim();
    // Os 7 primeiros campos do cabecalho precisam ficar intactos: se o pipe da
    // acao nao fosse escapado, o campo 5 seria "update" e o 6 "deals".
    const campos = linha.split(/(?<!\\)\|/);
    expect(campos.slice(0, 7)).toEqual([
      "CEF:0",
      "Promo",
      "Lux",
      "1.0",
      "update\\|deals",
      "update\\|deals",
      "5",
    ]);
  });

  it("cef escapa igual e quebra de linha no valor da extensao", () => {
    const linha = formatarEventos([{ ...EVENTO, table_name: "a=b\nc" }], "cef").trim();
    expect(linha).toContain("cs1=a\\=b c");
  });

  it("cef trata exclusao como mais severa que leitura", () => {
    const del = formatarEventos([{ ...EVENTO, action: "delete" }], "cef").trim().split("|")[6];
    const leitura = formatarEventos([{ ...EVENTO, action: "select" }], "cef").trim().split("|")[6];
    expect(Number(del)).toBeGreaterThan(Number(leitura));
  });
});

describe("mimeDoFormato", () => {
  it("mapeia cada formato", () => {
    expect(mimeDoFormato("ndjson")).toContain("ndjson");
    expect(mimeDoFormato("json")).toBe("application/json");
    expect(mimeDoFormato("cef")).toContain("text/plain");
  });
});

describe("ehFormatoStream", () => {
  it("aceita os tres formatos e recusa o resto", () => {
    expect(ehFormatoStream("ndjson")).toBe(true);
    expect(ehFormatoStream("cef")).toBe(true);
    expect(ehFormatoStream("json")).toBe(true);
    expect(ehFormatoStream("csv")).toBe(false);
  });
});

describe("assinarCorpo", () => {
  it("assina de forma deterministica e muda com o segredo", async () => {
    const a = await assinarCorpo("segredo-a", '{"x":1}');
    const b = await assinarCorpo("segredo-a", '{"x":1}');
    const c = await assinarCorpo("segredo-b", '{"x":1}');
    expect(a).toBe(b);
    expect(a).not.toBe(c);
    expect(a).toMatch(/^sha256=[0-9a-f]{64}$/);
  });
});