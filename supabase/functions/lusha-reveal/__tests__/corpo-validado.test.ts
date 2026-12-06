import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Item 17 do mapa (achados F36/E3): corpo do `lusha-reveal` validado por
 * esquema. Revelacao consome credito pago, entao o corpo tem que ser recusado
 * (400) antes de qualquer chamada a Lusha.
 *
 * Estes testes travam o comportamento que estava furado:
 *  - `metadata` chegava cru ao banco;
 *  - corpo que nao fosse JSON derrubava a function com 500;
 *  - a string "false" em revealEmails/revealPhones contava como verdadeira.
 */
const fonte = readFileSync(join(__dirname, "..", "index.ts"), "utf8");

describe("corpo do lusha-reveal", () => {
  it("valida por esquema em vez de ler campo a campo", () => {
    expect(fonte).toContain("safeParse(await req.json().catch(() => null))");
  });

  it("corpo que nao e JSON vira 400 e nao 500", () => {
    // O `.catch(() => null)` e o que impede o throw do req.json().
    expect(fonte).toContain("req.json().catch(() => null)");
    expect(fonte).toContain("corpoParsed.success");
  });

  it("recusa antes de chamar a Lusha (nao gasta credito com corpo invalido)", () => {
    const posParse = fonte.indexOf("CorpoSchema.safeParse");
    const posBusca = fonte.indexOf("checkOrgCreditBudget(");
    const posLusha = fonte.indexOf("LUSHA_REVEAL_URL, {");
    expect(posParse).toBeGreaterThan(0);
    // o teto de credito le contactIds.length: o parse tem de vir antes
    expect(posParse).toBeLessThan(posBusca);
    expect(posParse).toBeLessThan(posLusha);
  });

  it("mantem o teto de contatos por chamada", () => {
    expect(fonte).toContain('.max(100, "contactIds excede o limite');
  });

  it("mantem a mensagem que o front exibe para requestId ausente", () => {
    expect(fonte).toContain("retornado por lusha-decision-makers");
  });

  it("nao aceita string como booleano em revealEmails/revealPhones", () => {
    expect(fonte).toContain("revealEmails: z.boolean().default(true)");
    expect(fonte).toContain("revealPhones: z.boolean().default(true)");
  });
});
