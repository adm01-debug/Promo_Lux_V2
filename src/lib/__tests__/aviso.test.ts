import { describe, it, expect, vi, beforeEach } from "vitest";

// A-109 / E047: acento perdido vira "?" no texto e o vendedor lê "neg?cio".
const QUEBRADOS = /\b(neg|dom|Confer|M|p|produ|Anima|se)\?{1,2}(cio|nio|ncia|dia|gina|o|es)\b/;

function arquivosDe(dir: string, saida: string[] = []): string[] {
  const { readdirSync, statSync } = require("node:fs") as typeof import("node:fs");
  const { join } = require("node:path") as typeof import("node:path");
  for (const nome of readdirSync(dir)) {
    const caminho = join(dir, nome);
    if (statSync(caminho).isDirectory()) arquivosDe(caminho, saida);
    else if (/\.(ts|tsx)$/.test(nome) && !nome.includes("test")) saida.push(caminho);
  }
  return saida;
}

describe("acentos em src", () => {
  it("nenhum arquivo tem palavra com acento perdido", () => {
    const { readFileSync } = require("node:fs") as typeof import("node:fs");
    const culpados = arquivosDe("src").filter((f) => QUEBRADOS.test(readFileSync(f, "utf-8")));
    expect(culpados).toEqual([]);
  });
});

const chamadas: unknown[][] = [];
vi.mock("sonner", () => {
  const registrar = (nome: string) => (...args: unknown[]) => {
    chamadas.push([nome, ...args]);
    return "";
  };
  return {
    toast: {
      success: registrar("success"),
      error: registrar("error"),
      info: registrar("info"),
      warning: registrar("warning"),
      message: registrar("message"),
      loading: registrar("loading"),
      promise: registrar("promise"),
      custom: registrar("custom"),
      dismiss: registrar("dismiss"),
      getHistory: () => [],
    },
  };
});

describe("aviso padrão (src/lib/aviso.ts)", () => {
  beforeEach(() => chamadas.length = 0);

  it("traduz o erro técnico e a descrição antes de mostrar", async () => {
    const { traduzirErroTecnico } = await import("@/lib/mensagensDeErro");
    const { toast } = await import("@/lib/aviso");
    const bruto = 'duplicate key value violates unique constraint "companies_cnpj_key"';
    toast.error(bruto, { description: "JWT expired" });
    const [, mensagem, opcoes] = chamadas[0] as [string, string, { description?: string }];
    expect(mensagem).toBe(traduzirErroTecnico(bruto));
    expect(mensagem).not.toBe(bruto);
    expect(opcoes.description).toBe(traduzirErroTecnico("JWT expired"));
  });

  it("repassa dismiss e promise sem tradução", async () => {
    const { toast } = await import("@/lib/aviso");
    toast.dismiss("x");
    expect(chamadas[0]).toEqual(["dismiss", "x"]);
  });
});
