import { describe, it, expect } from "vitest";
import fs from "node:fs";
import path from "node:path";

/**
 * O achado 9339 nao foi a guarda faltar, e sim ninguem conferir a URL. Guarda
 * escrita e nao chamada e tanque vazio com ponteiro no cheio: este teste exige
 * que `enterDemoMode` e `loginOrDemo` terminem chamando `exigirForaDoLogin`.
 */
const fonte = fs.readFileSync(
  path.resolve(__dirname, "../../e2e/helpers/auth.ts"),
  "utf8",
);

describe("a guarda de login e chamada nos dois caminhos de entrada", () => {
  it("enterDemoMode e loginOrDemo chamam exigirForaDoLogin", () => {
    const chamadas = fonte.match(/await exigirForaDoLogin\(page\);/g) ?? [];
    expect(chamadas.length).toBeGreaterThanOrEqual(2);
  });
});
