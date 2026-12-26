import { describe, expect, it } from "vitest";
import {
  canonizarLinkedinUrl,
  inferirSenioridade,
  normalizarPerfil,
} from "../normalize.ts";
import { PerfilLinkedInSchema } from "../schema.ts";

type Perfil = ReturnType<typeof PerfilLinkedInSchema.parse>;

/** Mesma forma do antigo `validarPerfil`, agora sobre o schema. */
function validarPerfil(bruto: unknown): { perfil?: Perfil; erros: string[] } {
  const r = PerfilLinkedInSchema.safeParse(bruto);
  if (r.success) return { perfil: r.data, erros: [] };
  return {
    erros: r.error.issues.map(
      (i) => `${i.path.join(".") || "corpo"}: ${i.message}`,
    ),
  };
}

const base = {
  linkedin_url: "https://www.linkedin.com/in/ana-silva/?originalSubdomain=br",
  full_name: "  Ana   Silva ",
  headline: "Head of Sales na Acme",
  company_name: "Acme",
  company_website: "https://www.acme.com.br/sobre?utm=1",
};

describe("canonizarLinkedinUrl", () => {
  it("descarta query string, idioma e barra final", () => {
    expect(
      canonizarLinkedinUrl("https://br.linkedin.com/in/ana-silva/en?x=1"),
    ).toBe("https://www.linkedin.com/in/ana-silva");
  });

  it("mantem URL fora do padrao apenas sem sujeira", () => {
    expect(canonizarLinkedinUrl("https://exemplo.com/p/x?y=2")).toBe(
      "https://exemplo.com/p/x",
    );
  });
});

describe("normalizarPerfil", () => {
  it("colapsa espacos do nome e deriva dominio e publicId", () => {
    const { perfil } = validarPerfil(base);
    expect(perfil).toBeDefined();
    const n = normalizarPerfil(perfil!);
    expect(n.nome).toBe("Ana Silva");
    expect(n.linkedinUrl).toBe("https://www.linkedin.com/in/ana-silva");
    expect(n.publicId).toBe("ana-silva");
    expect(n.empresaDominio).toBe("acme.com.br");
    expect(n.cargo).toBe("Head of Sales na Acme");
  });

  it("transforma campo em branco em nulo", () => {
    const { perfil } = validarPerfil({ ...base, headline: "   " });
    const n = normalizarPerfil(perfil!);
    expect(n.cargo).toBeNull();
    expect(n.empresaSetor).toBeNull();
  });
});

describe("validarPerfil", () => {
  it("recusa URL de LinkedIn ausente", () => {
    const r = validarPerfil({ full_name: "Ana Silva" });
    expect(r.perfil).toBeUndefined();
    expect(r.erros.join(" ")).toContain("linkedin_url");
  });

  it("recusa nome com menos de 2 caracteres", () => {
    const r = validarPerfil({ ...base, full_name: "A" });
    expect(r.perfil).toBeUndefined();
    expect(r.erros.join(" ")).toContain("full_name");
  });

  it("recusa site de empresa que nao e http(s)", () => {
    const r = validarPerfil({
      ...base,
      company_website: "javascript:alert(1)",
    });
    expect(r.perfil).toBeUndefined();
    expect(r.erros.join(" ")).toContain("company_website");
  });

  it("recusa corpo que nao e objeto", () => {
    expect(validarPerfil("x").perfil).toBeUndefined();
    expect(validarPerfil([]).perfil).toBeUndefined();
  });
});

describe("inferirSenioridade", () => {
  it("nao rebaixa cargo alto por conter palavra de area", () => {
    expect(inferirSenioridade("Head of Sales")).toBe("director");
    expect(inferirSenioridade("Analista de Sales Ops")).toBe("individual");
  });

  it("reconhece c-level e retorna nulo sem cargo", () => {
    expect(inferirSenioridade("CEO & Founder")).toBe("c-level");
    expect(inferirSenioridade(null)).toBeNull();
  });
});
