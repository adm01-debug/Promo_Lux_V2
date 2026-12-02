// Teste estrutural do uso unico do nonce do fluxo OAuth de e-mail
// (etapa 164 / G18-4). O par connect/callback e todo IO, entao o contrato e
// conferido na fonte — o que nao pode regredir: o nonce e GUARDADO no inicio,
// e no retorno ele e consumido (apagado) e manda no escopo.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const connect = readFileSync(new URL("../../email-oauth-connect/index.ts", import.meta.url), "utf8");
const callback = readFileSync(new URL("../index.ts", import.meta.url), "utf8");

describe("email-oauth-connect: o nonce e guardado", () => {
  it("grava o nonce com dono, provedor e escopo", () => {
    const bloco = connect.slice(connect.indexOf('.from("oauth_state_nonces").insert('));
    expect(bloco.slice(0, 400)).toContain("nonce,");
    expect(bloco.slice(0, 400)).toContain("user_id: userId");
    expect(bloco.slice(0, 400)).toContain("provider,");
    expect(bloco.slice(0, 400)).toContain("scope_type: scopeType");
  });

  it("nao inicia o fluxo quando o nonce nao pode ser guardado", () => {
    expect(connect).toContain("if (nonceErr) {");
    expect(connect.slice(connect.indexOf("if (nonceErr) {"), connect.indexOf("return json({ url: authUrl"))).toContain("500");
  });

  it("o modo dry_run devolve antes de gastar nonce", () => {
    expect(connect.indexOf("if (dry_run) {")).toBeLessThan(connect.indexOf('.from("oauth_state_nonces").insert('));
  });
});

describe("email-oauth-callback: o nonce e de uso unico", () => {
  it("consome o nonce com DELETE (a validacao e o proprio consumo)", () => {
    const bloco = callback.slice(callback.indexOf('.from("oauth_state_nonces")'));
    const trecho = bloco.slice(0, 500);
    expect(trecho).toContain(".delete()");
    expect(trecho).toContain('.eq("nonce", nonce)');
    expect(trecho).toContain('.eq("user_id", userId)');
    expect(trecho).toContain('.gt("expires_at"');
  });

  it("recusa quando nao sobrou linha (inexistente, vencido ou ja usado)", () => {
    expect(callback).toContain("if (!consumido) {");
    expect(callback).toContain("já utilizado");
  });

  it("escopo e organizacao vem da linha guardada, nao do texto do state", () => {
    expect(callback).toContain('consumido.scope_type === "organization"');
    expect(callback).toContain("consumido.organization_id as string | null");
    // O `state` so serve para achar o nonce e conferir o usuario.
    expect(callback).not.toContain('stateParts[1] === "organization"');
    expect(callback).not.toContain("const stateOrgId");
  });

  it("confere que o provedor do retorno e o do inicio do fluxo", () => {
    expect(callback).toContain("consumido.provider !== provider");
  });

  it("consome o nonce antes de trocar o code por tokens", () => {
    expect(callback.indexOf('.from("oauth_state_nonces")'))
      .toBeLessThan(callback.indexOf("https://oauth2.googleapis.com/token"));
  });
});
