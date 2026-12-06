import { describe, expect, it } from "vitest";
import { descobrirPaginas } from "../web-scrape/discover.ts";

/**
 * G3 da AUDITORIA_FIRECRAWL.md: achar as paginas que importam dentro do site
 * da empresa (contato/equipe/carreiras) sem raspar o site inteiro.
 */
const home = (links: string[]) =>
  `<html><head><title>ACME</title></head><body>
  ${links.map((l, i) => `<a href="${l}">link ${i}</a>`).join("\n")}
  </body></html>`;

describe("descobrirPaginas", () => {
  it("acha as paginas por grupo", () => {
    const html = home([
      "/contato",
      "/sobre-nos",
      "/trabalhe-conosco",
      "/produtos",
    ]);
    const r = descobrirPaginas("https://acme.com.br", html, null);
    const grupos = r.paginas.map((p) => p.grupo).sort();
    expect(grupos).toEqual(["carreiras", "contato", "equipe", "produtos"]);
  });

  it("nao sai do dominio da empresa", () => {
    const html = home([
      "/contato",
      "https://outraempresa.com.br/contato",
      "https://blog.acme.com.br/contato",
    ]);
    const r = descobrirPaginas("https://acme.com.br", html, null);
    expect(r.paginas.map((p) => p.url)).toEqual([
      "https://acme.com.br/contato",
    ]);
  });

  it("trata www como o mesmo site", () => {
    const html = home(["https://www.acme.com.br/contato"]);
    const r = descobrirPaginas("https://acme.com.br", html, null);
    expect(r.paginas).toHaveLength(1);
  });

  it("respeita o robots.txt", () => {
    const html = home(["/contato", "/equipe"]);
    const robots = { rules: [{ path: "/contato", allow: false }] };
    const r = descobrirPaginas("https://acme.com.br", html, robots);
    expect(r.paginas.map((p) => p.grupo)).toEqual(["equipe"]);
  });

  it("respeita o limite", () => {
    const html = home(["/contato", "/equipe", "/carreiras", "/produtos"]);
    const r = descobrirPaginas("https://acme.com.br", html, null, 2);
    expect(r.paginas).toHaveLength(2);
    expect(r.excedentes).toBeGreaterThan(0);
  });

  it("nao repete o mesmo grupo nem a mesma URL", () => {
    const html = home([
      "/contato",
      "/contato/",
      "/fale-conosco",
      "/contact-us",
    ]);
    const r = descobrirPaginas("https://acme.com.br", html, null);
    expect(r.paginas).toHaveLength(1);
    expect(r.paginas[0].grupo).toBe("contato");
  });

  it("ignora ancoras, mailto, javascript e arquivos", () => {
    const html = home([
      "#topo",
      "mailto:vendas@acme.com.br",
      "javascript:void(0)",
      "/contato.pdf",
      "/equipe",
    ]);
    const r = descobrirPaginas("https://acme.com.br", html, null);
    expect(r.paginas.map((p) => p.url)).toEqual(["https://acme.com.br/equipe"]);
  });

  it("nao devolve a propria home", () => {
    const html = home(["https://acme.com.br/", "/contato"]);
    const r = descobrirPaginas("https://acme.com.br", html, null);
    expect(r.paginas.map((p) => p.url)).toEqual([
      "https://acme.com.br/contato",
    ]);
  });

  it("site sem pagina conhecida devolve lista vazia, nao erro", () => {
    const html = home(["/blog/post-1", "/politica-de-privacidade"]);
    const r = descobrirPaginas("https://acme.com.br", html, null);
    expect(r.paginas).toHaveLength(0);
  });

  it("normaliza link relativo sem barra inicial contra a home", () => {
    const html = home(["contato"]);
    const r = descobrirPaginas("https://acme.com.br/empresa/", html, null);
    // relativo resolve dentro de /empresa/, que e onde a home vive
    expect(r.paginas.map((p) => p.url)).toEqual([
      "https://acme.com.br/empresa/contato",
    ]);
  });
});
