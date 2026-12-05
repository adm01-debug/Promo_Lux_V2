import { describe, expect, it } from "vitest";
import {
  codigoSmtp,
  comandoRcpt,
  decidirComSondagens,
  ehContinuacao,
  interpretarRcpt,
  localPartAleatorio,
} from "../smtp-check.ts";

describe("smtp-check: parser de resposta", () => {
  it("le o codigo dos tres primeiros digitos", () => {
    expect(codigoSmtp("250 2.1.5 Ok")).toBe(250);
    expect(codigoSmtp("550 5.1.1 User unknown")).toBe(550);
  });

  it("resposta ilegivel vira 0, nao NaN nem crash", () => {
    expect(codigoSmtp("")).toBe(0);
    expect(codigoSmtp("erro de rede")).toBe(0);
  });

  it("distingue continuacao de resposta final", () => {
    expect(ehContinuacao("250-mail.example.com")).toBe(true);
    expect(ehContinuacao("250 mail.example.com")).toBe(false);
  });
});

describe("smtp-check: decisao do RCPT", () => {
  it("2xx e caixa existente", () => {
    expect(interpretarRcpt(250)).toBe("entregavel");
    expect(interpretarRcpt(251)).toBe("entregavel");
  });

  it("550/551/553 sao caixa inexistente", () => {
    expect(interpretarRcpt(550)).toBe("inexistente");
    expect(interpretarRcpt(551)).toBe("inexistente");
    expect(interpretarRcpt(553)).toBe("inexistente");
  });

  it("4xx (greylist) e 5xx generico nao reprovam o e-mail", () => {
    expect(interpretarRcpt(450)).toBe("indefinido");
    expect(interpretarRcpt(421)).toBe("indefinido");
    expect(interpretarRcpt(554)).toBe("indefinido");
    expect(interpretarRcpt(0)).toBe("indefinido");
  });
});

describe("smtp-check: catch-all", () => {
  it("dominio que aceita endereco aleatorio e catch-all", () => {
    expect(decidirComSondagens("entregavel", "entregavel")).toBe("catch_all");
  });

  it("dominio normal aceita o real e recusa o aleatorio", () => {
    expect(decidirComSondagens("entregavel", "inexistente")).toBe("entregavel");
  });

  it("caixa inexistente continua inexistente mesmo em dominio que aceita tudo", () => {
    // Servidor que aceita o aleatorio mas recusa o real e atipico; vale a resposta do real.
    expect(decidirComSondagens("inexistente", "entregavel")).toBe(
      "inexistente",
    );
  });

  it("sem resposta do destinatario real nao da para concluir nada", () => {
    expect(decidirComSondagens("indefinido", "entregavel")).toBe("indefinido");
  });
});

describe("smtp-check: montagem", () => {
  it("gera local-part diferente a cada chamada e com prefixo reconhecivel", () => {
    const a = localPartAleatorio();
    const b = localPartAleatorio(() => 0.5);
    expect(a).toMatch(/^naoexiste-[a-z0-9]{16}$/);
    expect(b).toBe("naoexiste-ssssssssssssssss");
  });

  it("comando RCPT usa a forma com colchetes angulares e CRLF", () => {
    expect(comandoRcpt("a@b.com")).toBe("RCPT TO:<a@b.com>\r\n");
  });
});
