import { describe, expect, it } from "vitest";
import { semCnpj } from "@/components/lux/companies/companyListFilters";

describe("E101 - empresa sem CNPJ", () => {
  it("conta como sem CNPJ quando nulo, vazio ou incompleto", () => {
    expect(semCnpj(null)).toBe(true);
    expect(semCnpj(undefined)).toBe(true);
    expect(semCnpj("")).toBe(true);
    expect(semCnpj("   ")).toBe(true);
    expect(semCnpj("123")).toBe(true);
    expect(semCnpj("12.345.678/00010")).toBe(true);
  });

  it("nao conta quando tem 14 digitos, mascarado ou cru", () => {
    expect(semCnpj("11222333000181")).toBe(false);
    expect(semCnpj("12.345.678/0001-90")).toBe(false);
    expect(semCnpj(" 11 222 333 0001 81 ")).toBe(false);
  });
});
