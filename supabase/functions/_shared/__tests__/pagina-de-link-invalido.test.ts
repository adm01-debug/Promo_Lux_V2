import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import {
  paginaDeLinkInvalido,
  respostaDeLinkInvalido,
  type MotivoDoLinkInvalido,
} from "../pagina-de-link-invalido.ts";

const MOTIVOS: MotivoDoLinkInvalido[] = [
  "url_invalida",
  "destinatario_invalido",
  "assinatura_invalida",
  "sem_configuracao",
];

describe("pagina de link invalido (A-079)", () => {
  it("usa o status HTTP certo para cada motivo", () => {
    expect(paginaDeLinkInvalido("url_invalida").status).toBe(400);
    expect(paginaDeLinkInvalido("destinatario_invalido").status).toBe(400);
    expect(paginaDeLinkInvalido("assinatura_invalida").status).toBe(403);
    expect(paginaDeLinkInvalido("sem_configuracao").status).toBe(500);
  });

  it("fala português com quem clicou, e diz o que fazer", () => {
    for (const motivo of MOTIVOS) {
      const { html } = paginaDeLinkInvalido(motivo);
      expect(html).toContain('lang="pt-BR"');
      expect(html).toMatch(/Abra o e-mail original|Peça um e-mail novo|Tente de novo/);
      // Nada de texto cru em ingles.
      expect(html).not.toMatch(/Invalid (URL|recipient|signature)|Not configured/);
    }
  });

  it("não carrega script nem recurso externo", () => {
    for (const motivo of MOTIVOS) {
      const { html } = paginaDeLinkInvalido(motivo);
      expect(html).not.toContain("<script");
      expect(html).not.toContain("http://");
      expect(html).not.toContain("https://");
    }
  });

  it("responde como HTML e sem cache", () => {
    const res = respostaDeLinkInvalido("assinatura_invalida", { "X-Teste": "1" });
    expect(res.status).toBe(403);
    expect(res.headers.get("Content-Type")).toBe("text/html; charset=utf-8");
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    expect(res.headers.get("X-Teste")).toBe("1");
  });

  it("track-click não devolve mais texto cru em inglês", () => {
    const fonte = readFileSync(
      new URL("../../track-click/index.ts", import.meta.url),
      "utf8",
    );
    expect(fonte).not.toContain('new Response("Invalid URL"');
    expect(fonte).not.toContain('new Response("Invalid recipient"');
    expect(fonte).not.toContain('new Response("Invalid signature"');
    expect(fonte).not.toContain('new Response("Not configured"');
    expect((fonte.match(/respostaDeLinkInvalido\(/g) ?? [])).toHaveLength(4);
  });
});
