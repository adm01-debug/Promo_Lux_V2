import { readdirSync, readFileSync } from "node:fs";
import ts from "typescript";
import { describe, expect, it } from "vitest";

/**
 * A-012: a política de conteúdo e a proteção contra iframe viajam no cabeçalho
 * HTTP (vercel.json), não só na meta tag — `frame-ancestors` e HSTS em `<meta>`
 * o navegador ignora. Este teste impede que a política volte a afrouxar ou que
 * as duas cópias saiam de sincronia.
 */
const raiz = process.cwd();
const vercel = JSON.parse(readFileSync(`${raiz}/vercel.json`, "utf8")) as {
  headers?: Array<{
    source: string;
    headers: Array<{ key: string; value: string }>;
  }>;
};
const html = readFileSync(`${raiz}/index.html`, "utf8");

function cabecalho(nome: string): string {
  const grupo = (vercel.headers ?? []).find((h) => h.source === "/(.*)");
  const achado = (grupo?.headers ?? []).find(
    (h) => h.key.toLowerCase() === nome.toLowerCase(),
  );
  return achado?.value ?? "";
}

const csp = cabecalho("Content-Security-Policy");

describe("cabeçalhos de segurança do site (A-012)", () => {
  it("serve a política de conteúdo como cabeçalho HTTP", () => {
    expect(csp).not.toBe("");
    expect(csp).toContain("default-src 'self'");
  });

  it("barra o site dentro de outro site", () => {
    expect(csp).toContain("frame-ancestors 'none'");
    expect(cabecalho("X-Frame-Options")).toBe("DENY");
  });

  it("não libera script embutido nem os domínios da Lovable (morta)", () => {
    expect(csp).not.toContain("'unsafe-inline' https://cdn.gpteng.co");
    expect(csp.match(/script-src [^;]*/)?.[0]).toBe(
      // Única exceção: a verificação antirrobô do login (A-021).
      "script-src 'self' https://challenges.cloudflare.com",
    );
    expect(csp).toContain("frame-src https://challenges.cloudflare.com;");
    expect(csp).not.toContain("cdn.gpteng.co");
    expect(csp).not.toContain("ai.gateway.lovable.dev");
  });

  it("mantém os cabeçalhos que o navegador ignora em meta tag", () => {
    expect(cabecalho("Strict-Transport-Security")).toContain(
      "max-age=31536000",
    );
    expect(cabecalho("X-Content-Type-Options")).toBe("nosniff");
    expect(cabecalho("Referrer-Policy")).toBe(
      "strict-origin-when-cross-origin",
    );
    // A meta de HSTS saiu: o navegador so respeita o cabeçalho.
    expect(html).not.toContain('http-equiv="Strict-Transport-Security"');
  });

  it("a meta tag repete a mesma política, sem as diretivas que só valem no cabeçalho", () => {
    const meta = html.match(
      /<meta http-equiv="Content-Security-Policy" content="([^"]*)"/,
    )?.[1];
    expect(meta).toBeTruthy();
    expect(csp).toBe(`${meta}; frame-ancestors 'none'`);
  });

  it("continua permitindo o que o site usa de verdade", () => {
    // Fontes do Google vem por @import em src/index.css.
    expect(csp).toContain("https://fonts.googleapis.com");
    expect(csp).toContain("https://fonts.gstatic.com");
    // Supabase (REST + realtime, inclusive a geocodificacao via gmaps-proxy) e
    // raspagem de mapas.
    expect(csp).toContain("https://*.supabase.co");
    expect(csp).toContain("wss://*.supabase.co");
    expect(csp).toContain("https://gmaps.atomicabr.com.br");
    // Tiles do mapa.
    expect(csp).toContain("https://*.tile.openstreetmap.org");
  });

  it("o navegador não fala com o Nominatim: a geocodificação é no servidor (A-073)", () => {
    expect(csp).not.toContain("nominatim.openstreetmap.org");

    // Sem os comentários, que podem citar o serviço; testes ficam de fora.
    const impressora = ts.createPrinter({ removeComments: true });
    const comChamada = readdirSync(`${raiz}/src`, {
      recursive: true,
      encoding: "utf8",
    })
      .filter(
        (f) =>
          /\.tsx?$/.test(f) &&
          !/(^|\/)(__tests__|test)\/|\.(test|spec)\./.test(f),
      )
      .filter((f) => {
        const texto = readFileSync(`${raiz}/src/${f}`, "utf8");
        // Só analisa quem cita o domínio: analisar todo o src estoura o tempo na CI.
        if (!texto.includes("nominatim.openstreetmap.org")) return false;
        const fonte = ts.createSourceFile(f, texto, ts.ScriptTarget.Latest);
        return impressora
          .printFile(fonte)
          .includes("nominatim.openstreetmap.org");
      });
    expect(comChamada).toEqual([]);
  });
});
