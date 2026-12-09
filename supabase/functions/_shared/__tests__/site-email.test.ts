import { afterEach, describe, expect, it } from "vitest";
import {
  emailDoSite,
  escolherEmail,
  extrairEmails,
  hostDoSite,
  preencherEmailsPorSite,
} from "../site-email.ts";

const realFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = realFetch;
});

function comFetch(mapa: Record<string, string>): string[] {
  const chamadas: string[] = [];
  globalThis.fetch = ((entrada: string | URL | Request) => {
    const url = typeof entrada === "string" ? entrada : entrada.toString();
    chamadas.push(url);
    const html = mapa[url];
    if (html === undefined) {
      return Promise.resolve(new Response("nao encontrado", { status: 404 }));
    }
    return Promise.resolve(
      new Response(html, { status: 200, headers: { "content-type": "text/html" } }),
    );
  }) as typeof fetch;
  return chamadas;
}

describe("extrairEmails", () => {
  it("descarta arquivo, dominio de lixo e caixa que nao responde", () => {
    const html = `
      <a href="mailto:Comercial@Acme.com.br">fale com a gente</a>
      <img src="logo@2x.png">
      <script src="https://sentry.io/x@sentry.io.js"></script>
      contato@example.com
      no-reply@acme.com.br
      comercial@acme.com.br
    `;
    expect(extrairEmails(html)).toEqual(["comercial@acme.com.br"]);
  });
});

describe("escolherEmail", () => {
  it("prefere o dominio do site e depois o prefixo comercial", () => {
    const emails = ["pessoal@gmail.com", "vendas@acme.com.br", "contato@acme.com.br"];
    expect(escolherEmail(emails, "acme.com.br")).toBe("contato@acme.com.br");
    expect(escolherEmail(["x@outro.com", "comercial@outro.com"], "acme.com.br")).toBe(
      "comercial@outro.com",
    );
    expect(escolherEmail([], "acme.com.br")).toBeNull();
  });
});

describe("hostDoSite", () => {
  it("normaliza com e sem esquema e sem www", () => {
    expect(hostDoSite("https://www.Acme.com.br/contato")).toBe("acme.com.br");
    expect(hostDoSite("acme.com.br")).toBe("acme.com.br");
    expect(hostDoSite("")).toBeNull();
    expect(hostDoSite(null)).toBeNull();
  });
});

describe("emailDoSite", () => {
  it("acha o e-mail na home", async () => {
    const chamadas = comFetch({
      "https://acme.com.br": `<p>Fale: <a href="mailto:contato@acme.com.br">contato</a></p>`,
    });
    expect(await emailDoSite("acme.com.br")).toBe("contato@acme.com.br");
    expect(chamadas).toHaveLength(1);
  });

  it("segue o link de contato quando a home nao tem e-mail", async () => {
    const chamadas = comFetch({
      "https://acme.com.br": `<a href="/fale-conosco">Contato</a>`,
      "https://acme.com.br/fale-conosco": `<p>comercial@acme.com.br</p>`,
    });
    expect(await emailDoSite("https://acme.com.br")).toBe("comercial@acme.com.br");
    expect(chamadas).toEqual(["https://acme.com.br", "https://acme.com.br/fale-conosco"]);
  });

  it("devolve null quando o site nao responde ou nao publica e-mail", async () => {
    comFetch({});
    expect(await emailDoSite("https://fora-do-ar.com.br")).toBeNull();

    comFetch({ "https://sem-email.com.br": `<p>Bem-vindo</p>` });
    expect(await emailDoSite("https://sem-email.com.br")).toBeNull();

    expect(await emailDoSite(null)).toBeNull();
  });
});

describe("preencherEmailsPorSite", () => {
  it("grava so quem tem e-mail e respeita o limite", async () => {
    const gravados: Array<[string, string]> = [];
    const chamadas = comFetch({
      "https://a.com.br": `<a href="mailto:sac@a.com.br">x</a>`,
      "https://b.com.br": `<p>sem email</p>`,
      "https://c.com.br": `<a href="mailto:contato@c.com.br">x</a>`,
      "https://d.com.br": `<a href="mailto:vendas@d.com.br">x</a>`,
    });

    const { tentadas, preenchidas } = await preencherEmailsPorSite(
      [
        { id: "1", website: "https://a.com.br" },
        { id: "2", website: "https://b.com.br" },
        { id: "3", website: null },
        { id: "4", website: "https://c.com.br" },
        { id: "5", website: "https://d.com.br" },
      ],
      (id, email) => {
        gravados.push([id, email]);
        return Promise.resolve(true);
      },
      { limite: 3 },
    );

    expect(tentadas).toBe(3);
    expect(preenchidas).toBe(2);
    expect(gravados.some(([id]) => id === "2")).toBe(false);
    expect(chamadas.some((u) => u.includes("d.com.br"))).toBe(false);
  });
});