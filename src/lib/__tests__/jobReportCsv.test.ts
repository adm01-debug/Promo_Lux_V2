import { describe, it, expect } from "vitest";
import { montarRelatorioDoJob } from "@/lib/jobReportCsv";

const job = {
  id: "job-1",
  name: "Raspagem SP",
  status: "completed",
  created_at: "2026-12-17T10:00:00.000Z",
  started_at: "2026-12-17T10:00:00.000Z",
  completed_at: "2026-12-17T10:01:30.000Z",
};

describe("montarRelatorioDoJob (A-087/A-089)", () => {
  it("neutraliza formula em nome de empresa raspado", () => {
    const csv = montarRelatorioDoJob(
      job,
      [],
      [
        {
          companies: {
            id: "c1",
            name: "=cmd|'/C calc'!A1",
            sector: "Tech",
            ipc_score: 80,
          },
        },
      ],
    );
    expect(csv).toContain(`"'=cmd|'/C calc'!A1"`);
    expect(csv).not.toContain(`"=cmd`);
  });

  it("nao corrompe numero negativo legitimo", () => {
    const csv = montarRelatorioDoJob(
      job,
      [],
      [{ companies: { id: "c1", name: "Alfa", ipc_score: -5 } }],
    );
    expect(csv).toContain('"-5"');
    expect(csv).not.toContain(`"'-5"`);
  });

  it("escapa aspas e virgula sem quebrar a coluna", () => {
    const csv = montarRelatorioDoJob(
      job,
      [],
      [{ companies: { id: "c1", name: 'Alfa "Beta", Ltda' } }],
    );
    expect(csv).toContain('"Alfa ""Beta"", Ltda"');
  });

  it("leva BOM, resumo, timeline e resultados", () => {
    const csv = montarRelatorioDoJob(
      job,
      [
        {
          name: "scrape",
          status: "completed",
          started_at: "2026-12-17T10:00:10.000Z",
          message: "ok",
          error_stack: null,
        },
      ],
      [{ companies: { id: "c1", name: "Alfa" } }],
    );
    expect(csv.startsWith("\uFEFF")).toBe(true);
    expect(csv).toContain("RESUMO DA EXECUÇÃO");
    expect(csv).toContain("TIMELINE DE EXECUÇÃO");
    expect(csv).toContain("RESULTADOS (LEADS)");
    expect(csv).toContain('"90s"');
    expect(csv).toContain('"scrape"');
  });

  it("aguenta execucao sem inicio e sem fim", () => {
    const csv = montarRelatorioDoJob({ id: "job-2" }, [], []);
    expect(csv).toContain('"Duração","-"');
    expect(csv).toContain('"Data","-"');
  });
});
