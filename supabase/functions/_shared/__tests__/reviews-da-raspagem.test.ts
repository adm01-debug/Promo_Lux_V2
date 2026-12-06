import { describe, expect, it } from "vitest";
import { extrairReviews } from "../scrape-results-save.ts";

/**
 * Item 45 do mapa de reverificacao: `company_reviews` nao tinha escritor.
 *
 * `CompanyReviewsList` (dentro de `CompanyDetailModal`) le a tabela, mas
 * nenhum caminho do sistema gravava -- a tela vivia em "Nenhuma avaliacao
 * individual coletada". A raspagem ja traz as avaliacoes na linha crua; agora
 * elas saem de `raw_data` e viram linhas em `company_reviews`.
 */

const ORG = "11111111-1111-1111-1111-111111111111";
const EMPRESA = "22222222-2222-2222-2222-222222222222";

describe("reviews da raspagem do Google Maps", () => {
  it("normaliza o formato aninhado do provedor", () => {
    const [r] = extrairReviews(
      {
        name: "Padaria X",
        reviews: [
          {
            review_id: "abc123",
            rating: 4,
            text: "  Pao muito bom  ",
            author: { name: "Maria", thumbnail: "https://img/m.png" },
            review_date: "2026-11-02T10:00:00Z",
            response: { text: "Obrigado!" },
          },
        ],
      },
      EMPRESA,
      ORG,
    );
    expect(r).toMatchObject({
      organization_id: ORG,
      company_id: EMPRESA,
      external_id: "abc123",
      author_name: "Maria",
      author_avatar: "https://img/m.png",
      rating: 4,
      comment: "Pao muito bom",
      owner_response: "Obrigado!",
      reviewed_at: "2026-11-02T10:00:00.000Z",
    });
  });

  it("aceita a grafia user_reviews, autor em texto e epoch em segundos", () => {
    const [r] = extrairReviews(
      {
        user_reviews: [
          {
            id: 7,
            stars: "5",
            snippet: "Otimo",
            author: "Joao",
            time: 1730000000,
          },
        ],
      },
      EMPRESA,
      ORG,
    );
    expect(r.external_id).toBe("7");
    expect(r.rating).toBe(5);
    expect(r.author_name).toBe("Joao");
    expect(r.reviewed_at).toBe(new Date(1730000000 * 1000).toISOString());
  });

  it("descarta avaliacao sem nota e sem texto", () => {
    expect(
      extrairReviews(
        { reviews: [{ review_id: "x", author: { name: "A" } }] },
        EMPRESA,
        ORG,
      ),
    ).toEqual([]);
  });

  it("descarta avaliacao sem chave externa, que duplicaria a cada sync", () => {
    expect(
      extrairReviews({ reviews: [{ rating: 3, text: "ok" }] }, EMPRESA, ORG),
    ).toEqual([]);
  });

  it("nao inventa review quando a raspagem veio sem o campo", () => {
    expect(extrairReviews({ name: "Sem reviews" }, EMPRESA, ORG)).toEqual([]);
    expect(extrairReviews({ reviews: "n/a" }, EMPRESA, ORG)).toEqual([]);
  });

  it("a chave externa e a mesma para que o upsert seja idempotente", () => {
    const linha = {
      reviews: [{ review_id: "abc123", rating: 4, text: "bom" }],
    };
    const a = extrairReviews(linha, EMPRESA, ORG);
    const b = extrairReviews(linha, EMPRESA, ORG);
    expect(a[0].external_id).toBe(b[0].external_id);
  });
});
