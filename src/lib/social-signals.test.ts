import { describe, it, expect } from "vitest";
import {
  classificarSentimento,
  extrairHandleInstagram,
  lerPerfil,
  lerPosts,
  resumirPosts,
  taxaEngajamento,
} from "./social-signals";

describe("extrairHandleInstagram", () => {
  it("aceita as formas que aparecem no banco", () => {
    expect(extrairHandleInstagram("@Loja.Arte")).toBe("loja.arte");
    expect(extrairHandleInstagram("loja_arte")).toBe("loja_arte");
    expect(
      extrairHandleInstagram("https://www.instagram.com/loja/?hl=pt-br"),
    ).toBe("loja");
    expect(extrairHandleInstagram("instagram.com/loja/")).toBe("loja");
  });

  it("recusa link que nao aponta para perfil", () => {
    expect(extrairHandleInstagram(null)).toBeNull();
    expect(extrairHandleInstagram("  ")).toBeNull();
    expect(extrairHandleInstagram("https://instagram.com/p/ABC123")).toBeNull();
    expect(
      extrairHandleInstagram("https://instagram.com/explore/tags/marketing"),
    ).toBeNull();
    expect(extrairHandleInstagram("https://facebook.com/loja")).toBeNull();
  });
});

describe("classificarSentimento", () => {
  it("texto sem marcador fica neutro", () => {
    expect(classificarSentimento("Nova colecao disponivel").sentimento).toBe(
      "neutro",
    );
    expect(classificarSentimento(null).score).toBe(0);
  });

  it("elogio e reclamacao puxam o score", () => {
    expect(
      classificarSentimento("Atendimento excelente, recomendo! 🔥").sentimento,
    ).toBe("positivo");
    expect(
      classificarSentimento("Pessimo, atraso no pedido e descaso").sentimento,
    ).toBe("negativo");
  });

  it("elogio e critica juntos ficam neutros em vez de escolher lado", () => {
    expect(
      classificarSentimento("Produto otimo mas a entrega teve atraso")
        .sentimento,
    ).toBe("neutro");
  });
});

describe("taxaEngajamento", () => {
  it("calcula percentual sobre seguidores", () => {
    expect(taxaEngajamento(90, 10, 1000)).toBe(10);
  });

  it("sem seguidores nao da para medir", () => {
    expect(taxaEngajamento(10, 1, null)).toBeNull();
    expect(taxaEngajamento(10, 1, 0)).toBeNull();
  });
});

const itens = [
  {
    source_type: "profile",
    username: "loja",
    fullName: "Loja",
    bio: "Brindes",
    followers: 2000,
    following: 100,
    posts: 42,
    verified: true,
    profilePicUrl: "https://cdn/img.jpg",
    businessCategory: "Comercio",
    city: "Sao Paulo",
  },
  {
    source_type: "posts",
    post: {
      id: "1",
      shortcode: "aaa",
      url: "https://instagram.com/p/aaa",
      caption: "Atendimento excelente!",
      likes: 100,
      commentsCount: 20,
      views: null,
      timestamp: "2026-12-01T10:00:00.000Z",
      isReel: false,
    },
    media: {
      type: "image",
      displayUrl: "https://cdn/a.jpg",
      thumbnailUrl: null,
    },
  },
  {
    source_type: "posts",
    post: {
      id: "2",
      shortcode: "bbb",
      url: "https://instagram.com/p/bbb",
      caption: "Pessimo, atraso e defeito",
      likes: 300,
      commentsCount: 80,
      views: 5000,
      timestamp: "2026-12-05T10:00:00.000Z",
      isReel: true,
    },
    media: {
      type: "video",
      displayUrl: null,
      thumbnailUrl: "https://cdn/b.jpg",
    },
  },
  { source_type: "posts", post: null },
];

describe("leitura da coleta", () => {
  it("le o perfil e ignora item sem post", () => {
    const perfil = lerPerfil(itens);
    expect(perfil?.usuario).toBe("loja");
    expect(perfil?.seguidores).toBe(2000);
    expect(perfil?.verificado).toBe(true);
  });

  it("ordena posts do mais recente e traz sentimento", () => {
    const posts = lerPosts(itens);
    expect(posts).toHaveLength(2);
    expect(posts[0].id).toBe("2");
    expect(posts[0].sentimento).toBe("negativo");
    expect(posts[0].tipo).toBe("video");
    expect(posts[0].imagem).toBe("https://cdn/b.jpg");
    expect(posts[1].sentimento).toBe("positivo");
  });

  it("resume engajamento e sentimento predominante", () => {
    const posts = lerPosts(itens);
    const resumo = resumirPosts(posts, 2000);
    expect(resumo.posts).toBe(2);
    expect(resumo.curtidasMedias).toBe(200);
    expect(resumo.comentariosMedios).toBe(50);
    // (120/2000 + 380/2000) / 2 = 12.5%
    expect(resumo.engajamentoMedio).toBe(12.5);
    expect(resumo.negativos).toBe(1);
    expect(resumo.positivos).toBe(1);
    expect(resumo.sentimentoPredominante).toBe("neutro");
    expect(resumo.ultimoPostEm).toBe("2026-12-05T10:00:00.000Z");
  });
});
