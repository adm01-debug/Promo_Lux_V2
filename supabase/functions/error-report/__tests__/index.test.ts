import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

/**
 * E325: o coletor de erro grava mascara. Message, stack e url podem trazer
 * e-mail, CPF/CNPJ, telefone ou token; antes deste teste iam crus para
 * client_error_reports. Le a fonte para fixar o contrato (o handler usa
 * service_role e nao roda em teste unitario).
 */
const fonte = readFileSync(resolve(__dirname, "..", "index.ts"), "utf8");

describe("E325 — coletor de erro mascara dado pessoal", () => {
  it("importa limpador de dado pessoal", () => {
    expect(fonte).toContain('from "../_shared/dado-pessoal.ts"');
  });

  it("limpa message, stack e url antes de gravar", () => {
    expect(fonte).toMatch(/message:\s*messageLimpa/);
    expect(fonte).toContain("limparDadoPessoal(body.stack)");
    expect(fonte).toContain("limparDadoPessoal(body.url)");
  });

  it("calcula a fingerprint com o texto ja limpo", () => {
    expect(fonte).toContain("fingerprint: await fingerprintar(origem, messageLimpa)");
  });
});
