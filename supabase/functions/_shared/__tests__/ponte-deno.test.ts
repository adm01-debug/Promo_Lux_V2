import { describe, expect, it } from "vitest";
import { assertRejects, assertThrows } from "./_shims/deno-asserts.ts";

// A ponte precisa reprovar o erro errado, como o std do Deno faz.
const rejeita = () => Promise.reject(new Error("[429] limite"));
const lanca = () => {
  throw new Error("[429] limite");
};

describe("ponte das asserções de erro do Deno", () => {
  it("assertRejects confere rejeição, classe e trecho", async () => {
    await expect(assertRejects(rejeita, Error, "429")).resolves.toBeInstanceOf(
      Error,
    );
    await expect(assertRejects(rejeita, "contexto")).resolves.toBeInstanceOf(
      Error,
    );
    await expect(assertRejects(rejeita, Error, "timeout")).rejects.toThrow();
    await expect(assertRejects(rejeita, TypeError)).rejects.toThrow();
    await expect(
      assertRejects(() => Promise.resolve(1), Error),
    ).rejects.toThrow();
  });

  it("assertThrows confere lançamento, classe e trecho", () => {
    expect(assertThrows(lanca, Error, "429")).toBeInstanceOf(Error);
    expect(() => assertThrows(lanca, Error, "timeout")).toThrow();
    expect(() => assertThrows(lanca, TypeError)).toThrow();
    expect(() => assertThrows(() => 1, Error)).toThrow();
  });
});
