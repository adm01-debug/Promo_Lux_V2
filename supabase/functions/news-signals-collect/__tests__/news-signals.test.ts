import { describe, expect, it } from "vitest";
import {
  chaveTitulo,
  classificarNoticia,
  extrairSinais,
  lerRss,
  montarConsultas,
  normalizarUrl,
  urlFeedGoogleNews,
} from "../../_shared/news-signals.ts";

const FEED = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel>
  <item>
    <title>Acme levanta R$ 50 milh&#245;es em rodada s&eacute;rie B - Valor</title>
    <link>https://news.google.com/rss/articles/abc?utm_source=x</link>
    <pubDate>Mon, 01 Dec 2026 10:00:00 GMT</pubDate>
    <description><![CDATA[<a href="x">Acme</a> captou investimento com fundo internacional]]></description>
    <source url="https://valor.globo.com">Valor Econ&ocirc;mico</source>
  </item>
  <item>
    <title>Acme abre 40 vagas de contrata&ccedil;&otilde;es em S&atilde;o Paulo</title>
    <link>https://news.google.com/rss/articles/def</link>
    <pubDate>Sun, 30 Nov 2026 08:00:00 GMT</pubDate>
    <description>Expans&atilde;o da equipe comercial</description>
    <source url="https://exame.com">Exame</source>
  </item>
  <item>
    <title>Item sem link</title>
    <description>descartar</description>
  </item>
</channel></rss>`;

describe("montarConsultas", () => {
  it("cria uma consulta por tipo e ignora nome vazio", () => {
    const consultas = montarConsultas("  Acme Ltda ");
    expect(consultas.map((c) => c.tipo)).toEqual([
      "funding",
      "hiring",
      "layoffs",
      "exec_change",
      "news",
    ]);
    expect(consultas[0].consulta).toContain('"Acme Ltda"');
    expect(montarConsultas("   ")).toEqual([]);
  });
});

describe("urlFeedGoogleNews", () => {
  it("codifica a consulta e fixa pt-BR/BR", () => {
    const url = new URL(urlFeedGoogleNews('"Acme" (vagas OR contratações)'));
    expect(url.searchParams.get("q")).toBe('"Acme" (vagas OR contratações)');
    expect(url.searchParams.get("hl")).toBe("pt-BR");
    expect(url.searchParams.get("ceid")).toBe("BR:pt-419");
  });
});

describe("lerRss", () => {
  it("lê itens válidos, decodifica entidades e descarta item sem link", () => {
    const noticias = lerRss(FEED);
    expect(noticias).toHaveLength(2);
    expect(noticias[0].titulo).toBe(
      "Acme levanta R$ 50 milhões em rodada série B - Valor",
    );
    expect(noticias[0].fonte).toBe("Valor Econômico");
    expect(noticias[0].urlFonte).toBe("https://valor.globo.com");
    expect(noticias[0].publicadoEm).toBe("2026-12-01T10:00:00.000Z");
    expect(noticias[0].resumo).toContain("captou investimento");
  });

  it("devolve lista vazia para feed inválido", () => {
    expect(lerRss("<html>nada</html>")).toEqual([]);
  });
});

describe("classificarNoticia", () => {
  it("reconhece rodada de investimento como força alta", () => {
    expect(
      classificarNoticia("Acme levanta R$ 50 milhões em rodada série B"),
    ).toMatchObject({ tipo: "funding", strength: "high" });
  });

  it("reconhece vagas/contratações como hiring", () => {
    expect(
      classificarNoticia("Acme abre 40 vagas de contratações em São Paulo"),
    ).toMatchObject({ tipo: "hiring", strength: "high" });
  });

  it("reconhece demissões em massa como layoffs", () => {
    expect(
      classificarNoticia("Acme demite 200 funcionários em demissões em massa"),
    ).toMatchObject({ tipo: "layoffs", strength: "high" });
  });

  it("reconhece troca de executivo", () => {
    expect(classificarNoticia("Acme nomeia novo CEO")).toMatchObject({
      tipo: "exec_change",
      strength: "high",
    });
  });

  it("cai em news/low quando nada casa", () => {
    expect(classificarNoticia("Acme inaugura filial em Curitiba")).toEqual({
      tipo: "news",
      strength: "low",
      termos: [],
    });
  });

  it("usa termo de apoio isolado como força média", () => {
    expect(
      classificarNoticia("Acme está com vaga aberta para analista"),
    ).toMatchObject({ tipo: "hiring", strength: "medium" });
  });

  it("não confunde demissão com contratação", () => {
    expect(classificarNoticia("Acme anuncia demissões").tipo).toBe("layoffs");
  });
});

describe("chaveTitulo e normalizarUrl", () => {
  it("ignora acento, caixa, pontuação e sufixo do veículo", () => {
    expect(chaveTitulo("Acme Levanta R$ 50 Milhões - Valor")).toBe(
      chaveTitulo("acme levanta r$ 50 milhoes"),
    );
  });

  it("remove parâmetros de rastreio", () => {
    expect(normalizarUrl("https://x.com/a?utm_source=y&id=1#top")).toBe(
      "https://x.com/a?id=1",
    );
  });
});

describe("extrairSinais", () => {
  const agora = new Date("2026-12-02T12:00:00.000Z");

  it("grava só sinais do tipo da consulta específica", () => {
    const sinais = extrairSinais(
      FEED,
      { tipo: "hiring", consulta: "x (vagas)" },
      { agora },
    );
    expect(sinais).toHaveLength(1);
    expect(sinais[0]).toMatchObject({ tipo: "hiring", strength: "high" });
    expect(sinais[0].metadata.url).toBe(
      "https://news.google.com/rss/articles/def",
    );
    expect(sinais[0].metadata.automatico).toBe(true);
  });

  it("na consulta genérica aceita os tipos classificados", () => {
    const sinais = extrairSinais(
      FEED,
      { tipo: "news", consulta: "x" },
      { agora },
    );
    expect(sinais.map((s) => s.tipo)).toEqual(["funding", "hiring"]);
  });

  it("corta notícia fora da janela", () => {
    // As duas notícias têm 26h e 52h: janela de 1 dia corta as duas.
    expect(
      extrairSinais(
        FEED,
        { tipo: "news", consulta: "x" },
        { agora, janelaDias: 1 },
      ),
    ).toHaveLength(0);
    const tresDias = extrairSinais(
      FEED,
      { tipo: "news", consulta: "x" },
      { agora, janelaDias: 3 },
    );
    expect(tresDias.map((s) => s.tipo)).toEqual(["funding", "hiring"]);
  });

  it("deduplica títulos repetidos", () => {
    // O RSS chega com entidades; o segundo item vira o mesmo título do primeiro.
    const repetido = FEED.replace(
      "Acme abre 40 vagas de contrata&ccedil;&otilde;es em S&atilde;o Paulo",
      "Acme levanta R$ 50 milh&otilde;es em rodada s&eacute;rie B - Valor",
    );
    const sinais = extrairSinais(
      repetido,
      { tipo: "news", consulta: "x" },
      { agora },
    );
    expect(sinais).toHaveLength(1);
    expect(sinais[0].tipo).toBe("funding");
  });
});
