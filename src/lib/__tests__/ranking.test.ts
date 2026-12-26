import { describe, it, expect } from "vitest";
import { rankBy, type LeaderboardRow } from "@/hooks/useLeaderboard";
import { agregarPorMembro } from "@/lib/ranking";

const AGORA = new Date("2030-03-15T12:00:00Z");

const linha = (
  user_id: string,
  month_start: string,
  porMoeda: [string, number][] = [],
  outros: Partial<LeaderboardRow> = {},
): LeaderboardRow => ({
  organization_id: "org",
  user_id,
  full_name: user_id,
  month_start,
  won_deals: porMoeda.length,
  won_value: porMoeda.reduce((s, [, v]) => s + v, 0),
  activities: 0,
  new_companies: 0,
  won_value_by_currency: porMoeda.map(([currency, total]) => ({
    currency,
    total,
  })),
  ...outros,
});

// Mesma ordem que o hook pede ao banco: mes mais recente primeiro.
const LINHAS = [
  linha("ana", "2030-03-01", [["BRL", 1000]], {
    activities: 2,
    new_companies: 1,
  }),
  linha("bia", "2030-03-01", [
    ["BRL", 700],
    ["USD", 300],
  ]),
  linha(
    "ana",
    "2030-02-01",
    [
      ["BRL", 2000],
      ["USD", 500],
    ],
    { activities: 3 },
  ),
  linha("ana", "2030-01-01", [["USD", 100]], { new_companies: 4 }),
  linha("bia", "2030-01-01", [["BRL", 2600]]),
  // Fora da janela de 3 meses.
  linha("ana", "2029-12-01", [["BRL", 9000]]),
];

const de = (rows: LeaderboardRow[], user: string) =>
  rows.find((r) => r.user_id === user)!;

describe("agregarPorMembro (A-125)", () => {
  it("1 mês: só o mês corrente, com a receita separada por moeda", () => {
    const rows = agregarPorMembro(LINHAS, 1, AGORA);

    expect(rows).toHaveLength(2);
    expect(de(rows, "ana")).toMatchObject({
      won_deals: 1,
      won_value: 1000,
      activities: 2,
      new_companies: 1,
    });
    expect(de(rows, "ana").won_value_by_currency).toEqual([
      { currency: "BRL", total: 1000 },
    ]);
    expect(de(rows, "bia").won_value_by_currency).toEqual([
      { currency: "BRL", total: 700 },
      { currency: "USD", total: 300 },
    ]);
  });

  it("3 meses: soma cada métrica e cada moeda, sem o mês anterior à janela", () => {
    const rows = agregarPorMembro(LINHAS, 3, AGORA);

    expect(de(rows, "ana")).toMatchObject({
      won_deals: 4,
      won_value: 3600,
      activities: 5,
      new_companies: 5,
    });
    expect(de(rows, "ana").won_value_by_currency).toEqual([
      { currency: "BRL", total: 3000 },
      { currency: "USD", total: 600 },
    ]);
    expect(de(rows, "bia")).toMatchObject({ won_deals: 3, won_value: 3600 });
    expect(de(rows, "bia").won_value_by_currency).toEqual([
      { currency: "BRL", total: 3300 },
      { currency: "USD", total: 300 },
    ]);
  });

  it("empate: os dois continuam no ranking com o mesmo valor, na ordem de chegada", () => {
    const rows = agregarPorMembro(LINHAS, 3, AGORA);

    expect(
      rankBy(rows, "won_value").map((r) => [r.user_id, r.won_value]),
    ).toEqual([
      ["ana", 3600],
      ["bia", 3600],
    ]);
  });
});
