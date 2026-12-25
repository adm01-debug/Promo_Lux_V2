import { describe, it, expect } from "vitest";
import { buildReportCsv, type SourceQualityRow } from "../sourceQualityReport";
import { buildCsv } from "../csv";
import { montarRelatorioDoJob } from "../jobReportCsv";

/**
 * E050 / A-089: os geradores de planilha do app não podem abrir fórmula vinda
 * de fora. `=`, `+`, `@` e `-` não numérico saem com apóstrofo; número negativo
 * legítimo continua número.
 */
const row = (over: Partial<SourceQualityRow>): SourceQualityRow => ({
  bucket_start: "2026-07-20T00:00:00Z",
  queue: "Comercial",
  source: "lusha",
  total: 10,
  with_email: 4,
  email_rate: 0.4,
  br_count: 3,
  br_rate: 0.3,
  suppressed: 1,
  suppression_rate: 0.1,
  ...over,
});

describe("buildReportCsv — fórmula neutralizada", () => {
  it("neutraliza a fonte vinda de fora e mantém números negativos", () => {
    const csv = buildReportCsv([
      row({ source: '=HYPERLINK("http://x")' }),
      row({ source: "@import", total: -5 }),
    ]);
    expect(csv).toContain("'=HYPERLINK");
    expect(csv).toContain("'@import");
    expect(csv).toContain("-5");
    expect(csv).not.toContain("'-5");
  });
});

describe("buildCsv — fórmula neutralizada", () => {
  it("neutraliza texto externo sem corromper número", () => {
    const csv = buildCsv(
      ["nome", "delta"],
      [
        ["=cmd", -5],
        ["+soma", -12.34],
      ],
    );
    expect(csv).toContain("'=cmd");
    expect(csv).toContain("'+soma");
    expect(csv).toContain("-5");
    expect(csv).not.toContain("'-5");
  });
});

describe("montarRelatorioDoJob — fórmula neutralizada", () => {
  it("neutraliza nome de empresa e de etapa", () => {
    const csv = montarRelatorioDoJob(
      { id: "j1", name: "=1+1" },
      [{ name: "@SUM", status: "ok" }],
      [{ companies: { id: "c1", name: "+empresa" } }],
    );
    expect(csv).toContain("'=1+1");
    expect(csv).toContain("'@SUM");
    expect(csv).toContain("'+empresa");
  });
});
