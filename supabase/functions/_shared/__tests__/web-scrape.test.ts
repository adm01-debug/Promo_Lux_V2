import { describe, it, expect } from "vitest";
import {
  parseRobotsTxt,
  isAllowed,
  cacheDeRobotsAindaVale,
  linhaDeCacheDeRobots,
  corpoDeRobots,
} from "../web-scrape/robots.ts";
import { extractContent } from "../web-scrape/html-to-markdown.ts";
import { isEmptyShell, isTransientHttp, hostnameOf } from "../web-scrape/heuristics.ts";

describe("robots.txt parser", () => {
  it("permite quando não há regras", () => {
    const p = parseRobotsTxt("");
    expect(isAllowed(p, "/qualquer")).toBe(true);
  });

  it("aplica Disallow para User-agent: *", () => {
    const txt = `User-agent: *\nDisallow: /admin\nAllow: /admin/public`;
    const p = parseRobotsTxt(txt);
    expect(isAllowed(p, "/admin/secret")).toBe(false);
    expect(isAllowed(p, "/admin/public/x")).toBe(true);
    expect(isAllowed(p, "/home")).toBe(true);
  });

  it("prefere grupo específico do UA sobre wildcard", () => {
    const txt = `User-agent: *\nDisallow: /\n\nUser-agent: lux-web-scraper\nAllow: /`;
    const p = parseRobotsTxt(txt, "lux-web-scraper");
    expect(isAllowed(p, "/qualquer")).toBe(true);
  });
});

// A-029: o robots.txt e lido com teto; um pedaco de linha nao pode virar regra.
describe("corpoDeRobots", () => {
  const cortado = "User-agent: *\nDisallow: /admin\nDisallow: /";

  it("devolve o texto inteiro quando nada foi cortado", () => {
    expect(corpoDeRobots({ texto: cortado, truncado: false, falhou: false })).toBe(cortado);
  });

  it("descarta a ultima linha incompleta no corte por tamanho", () => {
    const corpo = corpoDeRobots({ texto: cortado, truncado: true, falhou: false });
    expect(corpo).toBe("User-agent: *\nDisallow: /admin\n");
    expect(isAllowed(parseRobotsTxt(corpo), "/home")).toBe(true);
  });

  it("lança quando a leitura falhou no meio", () => {
    expect(() => corpoDeRobots({ texto: cortado, truncado: false, falhou: true })).toThrow(
      "robots_body_read_failed",
    );
  });
});

describe("extractContent", () => {
  it("extrai title, description e links", () => {
    const html = `<html><head><title>Ex</title><meta name="description" content="Desc"></head>
      <body><h1>Olá</h1><p>Mundo</p><a href="/x">Link</a></body></html>`;
    const r = extractContent(html, "https://a.com/");
    expect(r.title).toBe("Ex");
    expect(r.description).toBe("Desc");
    expect(r.markdown).toMatch(/# Olá/);
    expect(r.markdown).toMatch(/Mundo/);
    expect(r.links[0]).toEqual({ href: "https://a.com/x", text: "Link" });
  });

  it("remove script e style", () => {
    const html = `<html><body><script>alert(1)</script><p>ok</p><style>a{}</style></body></html>`;
    const r = extractContent(html);
    expect(r.markdown).not.toMatch(/alert/);
    expect(r.markdown).toMatch(/ok/);
  });
});

describe("heurísticas", () => {
  it("detecta SPA shell vazio", () => {
    const html = `<html><body><div id="root"></div><script src="a"></script><script src="b"></script></body></html>`;
    expect(isEmptyShell(html, 20)).toBe(true);
  });

  it("classifica status transitório vs permanente", () => {
    expect(isTransientHttp(null)).toBe(true);
    expect(isTransientHttp(429)).toBe(true);
    expect(isTransientHttp(503)).toBe(true);
    expect(isTransientHttp(404)).toBe(false);
    expect(isTransientHttp(401)).toBe(false);
  });

  it("extrai hostname", () => {
    expect(hostnameOf("https://Example.COM/x")).toBe("example.com");
    expect(hostnameOf("bad")).toBe(null);
  });
});

// A-075: o cache de robots.txt gravava/lia a coluna `body`, que nao existe em
// `public.robots_cache` (host, robots_txt, http_status, fetched_at,
// expires_at). Estes casos fixam os nomes reais e a janela de validade.
describe("cache de robots.txt", () => {
  const agora = new Date("2026-12-17T12:00:00.000Z");

  it("monta a linha com as colunas que a tabela tem", () => {
    const linha = linhaDeCacheDeRobots({
      host: "exemplo.com",
      robotsTxt: "User-agent: *\nDisallow: /privado",
      httpStatus: 200,
      agora,
      ttlHoras: 24,
    });
    expect(Object.keys(linha).sort()).toEqual(
      ["expires_at", "fetched_at", "host", "http_status", "robots_txt"],
    );
    expect(linha.robots_txt).toContain("Disallow: /privado");
    expect(linha.fetched_at).toBe("2026-12-17T12:00:00.000Z");
    expect(linha.expires_at).toBe("2026-12-18T12:00:00.000Z");
  });

  it("robots.txt vazio nao vira nulo (coluna e NOT NULL)", () => {
    expect(linhaDeCacheDeRobots({ host: "x.com", robotsTxt: "" }).robots_txt).toBe("");
    expect(linhaDeCacheDeRobots({ host: "x.com", robotsTxt: "" }).http_status).toBeNull();
  });

  it("usa expires_at para decidir a validade", () => {
    const base = { fetched_at: "2026-12-16T12:00:00.000Z" };
    expect(cacheDeRobotsAindaVale({ ...base, expires_at: "2026-12-17T13:00:00.000Z" }, agora.getTime())).toBe(true);
    expect(cacheDeRobotsAindaVale({ ...base, expires_at: "2026-12-17T11:00:00.000Z" }, agora.getTime())).toBe(false);
  });

  it("sem expires_at cai no TTL sobre fetched_at", () => {
    expect(cacheDeRobotsAindaVale({ fetched_at: "2026-12-17T01:00:00.000Z" }, agora.getTime(), 24)).toBe(true);
    expect(cacheDeRobotsAindaVale({ fetched_at: "2026-12-15T01:00:00.000Z" }, agora.getTime(), 24)).toBe(false);
  });

  it("sem linha e com data invalida, nunca vale", () => {
    expect(cacheDeRobotsAindaVale(null, agora.getTime())).toBe(false);
    expect(cacheDeRobotsAindaVale({ expires_at: "nao-e-data" }, agora.getTime())).toBe(false);
  });
});
