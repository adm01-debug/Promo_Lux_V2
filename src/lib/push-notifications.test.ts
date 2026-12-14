import { describe, expect, it } from "vitest";
import {
  chavePublica,
  pushSuportado,
  urlBase64ParaBytes,
} from "@/lib/push-notifications";

describe("urlBase64ParaBytes", () => {
  it("converte base64url para os bytes originais", () => {
    // "LUX" em base64url continua "TFVY" (sem caracteres especiais).
    const bytes = new Uint8Array(urlBase64ParaBytes("TFVY") as Uint8Array);
    expect(Array.from(bytes)).toEqual([0x4c, 0x55, 0x58]);
  });

  it("trata '-' e '_' como '+' e '/'", () => {
    // bytes [0xfb, 0xff] -> base64 "+/8=" -> base64url "-_8"
    const bytes = new Uint8Array(urlBase64ParaBytes("-_8") as Uint8Array);
    expect(Array.from(bytes)).toEqual([0xfb, 0xff]);
  });

  it("aceita chave VAPID de 65 bytes (formato real do navegador)", () => {
    const base64url = "B".repeat(87); // 87 chars sem padding = 65 bytes
    const bytes = new Uint8Array(urlBase64ParaBytes(base64url) as Uint8Array);
    expect(bytes.length).toBe(65);
  });
});

describe("configuracao do push", () => {
  it("sem a chave VAPID no build, o push fica desligado", () => {
    expect(chavePublica()).toBeNull();
  });

  it("fora do navegador o push nao e suportado", () => {
    expect(pushSuportado()).toBe(false);
  });
});
