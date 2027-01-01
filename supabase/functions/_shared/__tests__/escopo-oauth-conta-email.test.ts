import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * E180 (DLG-DPA-S4-3) — a conexao de e-mail pede leitura da caixa inteira e,
 * desde o G8, tambem a agenda. O DPA/DPIA descrevem o que fica: escrita de
 * evento de tarefa (`calendar.events` no Google, `Calendars.ReadWrite` no
 * Outlook) e leitura de e-mail — nada de escopo que de acesso a agenda de
 * terceiro (`calendar` completo, `Calendars.Read.Shared`,
 * `Calendars.ReadWrite.Shared`) nem a compartilhamento.
 *
 * O teste trava os escopos publicados na URL de autorizacao para que uma
 * mudanca de escopo apareca na revisao, em vez de entrar so com o texto do
 * codigo alterado.
 */
const fonte = readFileSync(
  join(__dirname, "..", "..", "email-oauth-connect", "index.ts"),
  "utf8",
);

function bloco(nome: string): string {
  const i = fonte.indexOf(`const ${nome} = [`);
  expect(i).toBeGreaterThan(-1);
  const fim = fonte.indexOf("];", i);
  expect(fim).toBeGreaterThan(i);
  return fonte.slice(i, fim);
}

describe("escopo OAuth de conta de e-mail", () => {
  it("Google: agenda so de evento, sem acesso ao calendario inteiro nem a terceiros", () => {
    const g = bloco("GMAIL_SCOPES");
    expect(g).toContain("https://www.googleapis.com/auth/calendar.events");
    expect(g).not.toMatch(/auth\/calendar["']/);
    expect(g).not.toMatch(/calendar\.(readonly|settings|events\.owned)/);
  });

  it("Outlook: agenda so de escrita de evento proprio, sem escopo compartilhado", () => {
    const o = bloco("OUTLOOK_SCOPES");
    expect(o).toContain("https://graph.microsoft.com/Calendars.ReadWrite");
    expect(o).not.toMatch(/Calendars\.(Read|ReadWrite)\.Shared/);
  });

  it("mantem o que a conexao realmente usa: envio e leitura de e-mail", () => {
    expect(bloco("GMAIL_SCOPES")).toContain("gmail.send");
    expect(bloco("GMAIL_SCOPES")).toContain("gmail.readonly");
    expect(bloco("OUTLOOK_SCOPES")).toContain("Mail.Send");
    expect(bloco("OUTLOOK_SCOPES")).toContain("Mail.Read");
  });
});
