import { describe, it, expect } from "vitest";
import { checarEmailSemCusto, statusDeChecagem } from "../validacao-email.ts";

const mxFixo = (lista: string[]) => async (_dominio: string) => lista;

describe("checarEmailSemCusto", () => {
  it("formato invalido reprova sem consultar DNS", async () => {
    let chamado = false;
    const c = await checarEmailSemCusto("sem-arroba", async () => {
      chamado = true;
      return [];
    });
    expect(c.valid).toBe(false);
    expect(c.checks.format).toBe(false);
    expect(c.score).toBe(0);
    expect(chamado).toBe(false);
    expect(statusDeChecagem(c)).toBe("invalido");
  });

  it("dominio descartavel e conta de papel ficam fora", async () => {
    const c = await checarEmailSemCusto(
      "info@exemplo.com",
      mxFixo(["mx.exemplo.com"]),
    );
    expect(c.checks.not_role_account).toBe(false);
    expect(c.issues.join(" ")).toContain("Conta de papel");
    const d = await checarEmailSemCusto(
      "ana@mailinator.com",
      mxFixo(["mx.mailinator.com"]),
    );
    expect(d.checks.not_disposable).toBe(false);
    expect(d.issues.join(" ")).toContain("descart");
  });

  it("dominio sem MX nem A reprova", async () => {
    const c = await checarEmailSemCusto(
      "ana@dominio-morto-exemplo.com",
      mxFixo([]),
    );
    expect(c.checks.has_mx).toBe(false);
    expect(c.valid).toBe(false);
    expect(statusDeChecagem(c)).toBe("invalido");
  });

  it("e-mail valido com MX passa e vira status valido", async () => {
    const c = await checarEmailSemCusto(
      "ana@exemplo.com",
      mxFixo(["mx.exemplo.com"]),
    );
    expect(c.valid).toBe(true);
    expect(c.score).toBeGreaterThanOrEqual(60);
    expect(statusDeChecagem(c)).toBe("valido");
  });
});
