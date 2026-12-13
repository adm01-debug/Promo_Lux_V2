import { describe, expect, it } from "vitest";
import {
  HELP_ARTICLES,
  HELP_CATEGORIES,
  buscarArtigos,
  categoriasComArtigos,
  normalizarTermo,
} from "./helpContent";

describe("central de ajuda", () => {
  it("todo artigo tem titulo, resumo, categoria valida e pelo menos um passo", () => {
    const categorias = new Set(HELP_CATEGORIES.map((c) => c.id));
    for (const artigo of HELP_ARTICLES) {
      expect(artigo.titulo.length).toBeGreaterThan(0);
      expect(artigo.resumo.length).toBeGreaterThan(0);
      expect(categorias.has(artigo.categoria)).toBe(true);
      expect(artigo.passos.length).toBeGreaterThan(0);
    }
  });

  it("nao publica o dominio morto lux-ai.com.br", () => {
    const texto = JSON.stringify(HELP_ARTICLES);
    expect(texto).not.toContain("lux-ai.com.br");
  });

  it("termo vazio devolve todos os artigos", () => {
    expect(buscarArtigos("")).toHaveLength(HELP_ARTICLES.length);
  });

  it("busca ignora acento e caixa", () => {
    expect(normalizarTermo("Prospecção")).toBe("prospeccao");
    const porAcento = buscarArtigos("Prospecção");
    const semAcento = buscarArtigos("prospeccao");
    expect(porAcento).toHaveLength(semAcento.length);
    expect(porAcento.length).toBeGreaterThan(0);
  });

  it("busca encontra artigo pelo texto de um passo", () => {
    const achados = buscarArtigos("descadastro");
    expect(achados.length).toBeGreaterThan(0);
    expect(achados.some((a) => a.id === "supressao-descadastro")).toBe(true);
  });

  it("filtra por categoria", () => {
    const api = buscarArtigos("", "api");
    expect(api.length).toBeGreaterThan(0);
    expect(api.every((a) => a.categoria === "api")).toBe(true);
  });

  it("termo sem correspondencia devolve lista vazia", () => {
    expect(buscarArtigos("zzzz-nao-existe")).toHaveLength(0);
  });

  it("todas as categorias listadas possuem ao menos um artigo", () => {
    const usadas = categoriasComArtigos();
    expect(usadas).toHaveLength(HELP_CATEGORIES.length);
  });
});