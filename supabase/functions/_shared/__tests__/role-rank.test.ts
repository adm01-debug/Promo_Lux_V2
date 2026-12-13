import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { hasMinRole } from "../role-rank.ts";

Deno.test("gerente atende sdr e manager, mas nao admin", () => {
  assertEquals(hasMinRole("manager", "sdr"), true);
  assertEquals(hasMinRole("manager", "manager"), true);
  assertEquals(hasMinRole("manager", "admin"), false);
});

Deno.test("hierarquia antiga segue igual", () => {
  assertEquals(hasMinRole("admin", "admin"), true);
  assertEquals(hasMinRole("sdr", "sdr"), true);
  assertEquals(hasMinRole("sdr", "manager"), false);
  assertEquals(hasMinRole("viewer", "sdr"), false);
  assertEquals(hasMinRole("viewer", "viewer"), true);
});

Deno.test("papel desconhecido ou vazio nunca atende", () => {
  assertEquals(hasMinRole(null, "viewer"), false);
  assertEquals(hasMinRole("", "viewer"), false);
  assertEquals(hasMinRole("dono", "viewer"), false);
});