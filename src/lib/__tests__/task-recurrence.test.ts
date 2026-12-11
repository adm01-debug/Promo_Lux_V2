import { describe, it, expect } from "vitest";
import { proximoVencimento } from "@/lib/task-recurrence";

describe("proximoVencimento", () => {
  it("nao repete quando recurrence e none", () => {
    expect(proximoVencimento(new Date("2026-12-10T12:00:00.000Z"), "none")).toBeNull();
  });

  it("avanca um dia, uma semana e um mes", () => {
    const base = new Date("2026-12-10T12:00:00.000Z");
    expect(proximoVencimento(base, "daily")?.toISOString()).toBe("2026-12-11T12:00:00.000Z");
    expect(proximoVencimento(base, "weekly")?.toISOString()).toBe("2026-12-17T12:00:00.000Z");
    expect(proximoVencimento(base, "monthly")?.toISOString()).toBe("2027-01-10T12:00:00.000Z");
  });

  it("mensal em dia 31 nao transborda para o mes seguinte", () => {
    const base = new Date("2027-01-31T12:00:00.000Z");
    expect(proximoVencimento(base, "monthly")?.toISOString()).toBe("2027-02-28T12:00:00.000Z");
  });

  it("nao muta a data de referencia", () => {
    const base = new Date("2026-12-10T12:00:00.000Z");
    proximoVencimento(base, "daily");
    expect(base.toISOString()).toBe("2026-12-10T12:00:00.000Z");
  });
});
