// Etapa 143: quando um relatorio agendado dispara.
//
// O defeito corrigido: a regra antiga exigia que o dia da execucao fosse
// exatamente `day_of_week`/`day_of_month`. Se a funcao nao rodasse naquele dia,
// o periodo inteiro passava sem envio e o cron respondia 200 com `due: 0` —
// falha silenciosa, sem linha em `scheduled_report_runs`.
import { describe, expect, it } from "vitest";
import { devidoEm, isDue, periodStart, type AgendaDoRelatorio } from "../agenda.ts";

const base = { day_of_week: null, day_of_month: null, last_sent_at: null } as const;

const diario = (hora = 7, extra: Partial<AgendaDoRelatorio> = {}): AgendaDoRelatorio =>
  ({ ...base, frequency: "daily", hour_utc: hora, ...extra });

const semanal = (dia: number, hora = 9, extra: Partial<AgendaDoRelatorio> = {}): AgendaDoRelatorio =>
  ({ ...base, frequency: "weekly", day_of_week: dia, hour_utc: hora, ...extra });

const mensal = (dia: number | null, hora = 8, extra: Partial<AgendaDoRelatorio> = {}): AgendaDoRelatorio =>
  ({ ...base, frequency: "monthly", day_of_month: dia, hour_utc: hora, ...extra });

const utc = (iso: string) => new Date(`${iso}Z`);

describe("periodStart", () => {
  it("semanal comeca na segunda-feira", () => {
    expect(periodStart(utc("2026-12-12T11:00:00"), "weekly").toISOString()).toBe("2026-12-07T00:00:00.000Z");
  });

  it("mensal comeca no dia 1 e diario no dia corrente", () => {
    expect(periodStart(utc("2026-12-12T11:00:00"), "monthly").toISOString()).toBe("2026-12-01T00:00:00.000Z");
    expect(periodStart(utc("2026-12-12T11:00:00"), "daily").toISOString()).toBe("2026-12-12T00:00:00.000Z");
  });
});

describe("relatorio diario", () => {
  it("nao dispara antes do horario configurado", () => {
    expect(isDue(diario(7), utc("2026-12-12T06:59:00"))).toBe(false);
    expect(isDue(diario(7), utc("2026-12-12T07:00:00"))).toBe(true);
  });

  it("nao dispara duas vezes no mesmo dia", () => {
    expect(isDue(diario(7, { last_sent_at: "2026-12-12T07:00:12+00:00" }), utc("2026-12-12T15:00:00"))).toBe(false);
    // envio de ontem nao bloqueia hoje
    expect(isDue(diario(7, { last_sent_at: "2026-12-11T07:00:12+00:00" }), utc("2026-12-12T15:00:00"))).toBe(true);
  });
});

describe("relatorio semanal", () => {
  it("dispara no dia e hora escolhidos", () => {
    // 2026-12-11 e sexta-feira
    expect(isDue(semanal(5), utc("2026-12-11T08:59:00"))).toBe(false);
    expect(isDue(semanal(5), utc("2026-12-11T09:00:00"))).toBe(true);
  });

  it("recupera o envio quando o dia escolhido passou sem execucao", () => {
    expect(isDue(semanal(5), utc("2026-12-12T09:00:00"))).toBe(true);
  });

  it("nao antecipa o envio para antes do dia escolhido", () => {
    // quinta-feira da mesma semana
    expect(isDue(semanal(5), utc("2026-12-10T23:00:00"))).toBe(false);
  });

  it("domingo e o ultimo dia do periodo (semana comeca na segunda)", () => {
    expect(isDue(semanal(0), utc("2026-12-12T09:00:00"))).toBe(false);
    expect(isDue(semanal(0), utc("2026-12-13T09:00:00"))).toBe(true);
  });

  it("envio anterior na mesma semana bloqueia novo envio", () => {
    expect(isDue(semanal(5, 9, { last_sent_at: "2026-12-11T09:00:05+00:00" }), utc("2026-12-12T09:00:00"))).toBe(false);
  });
});

describe("relatorio mensal", () => {
  it("dispara no dia e hora escolhidos", () => {
    expect(isDue(mensal(1), utc("2026-12-01T07:59:00"))).toBe(false);
    expect(isDue(mensal(1), utc("2026-12-01T08:00:00"))).toBe(true);
  });

  it("recupera o envio quando o dia escolhido passou sem execucao", () => {
    expect(isDue(mensal(1), utc("2026-12-12T08:00:00"))).toBe(true);
  });

  it("envio do mes anterior nao bloqueia o mes corrente", () => {
    expect(isDue(mensal(1, 8, { last_sent_at: "2026-11-01T08:00:05+00:00" }), utc("2026-12-12T08:00:00"))).toBe(true);
  });

  it("sem dia escolhido vale o dia 1", () => {
    expect(devidoEm(mensal(null), utc("2026-12-12T08:00:00")).toISOString()).toBe("2026-12-01T08:00:00.000Z");
  });
});
