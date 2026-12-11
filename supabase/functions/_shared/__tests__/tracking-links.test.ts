import { describe, expect, it } from "vitest";
import {
  openTrackingUrl,
  clickTrackingUrl,
  applyEmailTracking,
  comUtm,
  verifyTrackingParams,
} from "../tracking-links.ts";

const BASE = "https://pttzwlbidamibjssqiqb.supabase.co";
const SECRET = "test-secret-tracking";
const RECIPIENT = "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa";

describe("tracking-links", () => {
  it("abre pixel com parâmetros assinados que o track-open aceita", async () => {
    const url = await openTrackingUrl(BASE, RECIPIENT, SECRET);
    expect(url).toContain("/functions/v1/track-open");
    const u = new URL(url);
    const sig = u.searchParams.get("s")!;
    expect(sig.length).toBeGreaterThan(20);
    // Etapa 163: o link carrega `t` e a assinatura cobre essa data.
    const t = u.searchParams.get("t")!;
    expect(Number(t)).toBeGreaterThan(0);
    expect(await verifyTrackingParams(RECIPIENT, null, sig, SECRET, t)).toBe(true);
  });

  it("gera link de click assinado para a URL destino", async () => {
    const url = await clickTrackingUrl(BASE, RECIPIENT, "https://empresa.com/promo", SECRET);
    const u = new URL(url);
    expect(u.pathname).toContain("/functions/v1/track-click");
    expect(u.searchParams.get("u")).toBe("https://empresa.com/promo");
    expect(
      await verifyTrackingParams(
        RECIPIENT,
        "https://empresa.com/promo",
        u.searchParams.get("s"),
        SECRET,
        u.searchParams.get("t"),
      ),
    ).toBe(true);
    // Sem a data, a mesma assinatura nao passa: a data faz parte da mensagem.
    expect(await verifyTrackingParams(RECIPIENT, "https://empresa.com/promo", u.searchParams.get("s"), SECRET)).toBe(false);
  });

  it("aplica pixel e reescreve links no corpo, preservando o texto original", async () => {
    const body = "Olá, veja nossa oferta: https://empresa.com/promo\n" +
      "E o blog: https://blog.empresa.com/artigo";
    const { html, trackedCount } = await applyEmailTracking(BASE, RECIPIENT, body, SECRET);
    expect(trackedCount).toBe(2);
    expect(html).toContain("<img src=");
    expect(html).toContain("/functions/v1/track-open?");
    expect(html).toContain("/functions/v1/track-click?");
    // O texto simples continua legível no HTML
    expect(html).toContain("veja nossa oferta:");
    expect(html).toContain("E o blog:");
  });

  it("não faz wrap de links que já são do domínio público (evita redirect recursivo)", async () => {
    const inner = `${BASE}/functions/v1/track-open?r=x&s=y`;
    const { html } = await applyEmailTracking(BASE, RECIPIENT, `Veja ${inner} aí`, SECRET);
    expect(html).toContain(`href="${inner.replace(/&/g, "&amp;")}"`);
    expect((html.match(/functions\/v1\/track-click/g) ?? []).length).toBe(0);
  });

  it("acrescenta UTMs sem sobrescrever os que o remetente ja colocou", () => {
    expect(comUtm("https://empresa.com/promo", {
      source: "promo-lux",
      medium: "email",
      campaign: "black-friday",
      content: "passo-1",
    })).toBe("https://empresa.com/promo?utm_source=promo-lux&utm_medium=email&utm_campaign=black-friday&utm_content=passo-1");

    const comUtmPropria = comUtm("https://empresa.com/promo?utm_source=newsletter", { source: "promo-lux", medium: "email" });
    const u = new URL(comUtmPropria);
    expect(u.searchParams.get("utm_source")).toBe("newsletter");
    expect(u.searchParams.get("utm_medium")).toBe("email");
  });

  it("devolve a URL intacta quando o destino nao e URL valida", () => {
    expect(comUtm("nao-e-url", { source: "promo-lux" })).toBe("nao-e-url");
  });

  it("assina a URL COM as UTMs, para o track-click receber o mesmo destino", async () => {
    const url = await clickTrackingUrl(BASE, RECIPIENT, "https://empresa.com/promo", SECRET, undefined, {
      source: "promo-lux",
      medium: "email",
      campaign: "black-friday",
      content: "passo-1",
    });
    const u = new URL(url);
    const destino = u.searchParams.get("u")!;
    expect(destino).toContain("utm_campaign=black-friday");
    expect(destino).toContain("utm_content=passo-1");
    expect(await verifyTrackingParams(RECIPIENT, destino, u.searchParams.get("s"), SECRET, u.searchParams.get("t"))).toBe(true);
  });

  it("aplica as UTMs nos links reescritos do corpo", async () => {
    const { html } = await applyEmailTracking(BASE, RECIPIENT, "Veja https://empresa.com/promo", SECRET, undefined, {
      source: "promo-lux",
      campaign: "black-friday",
    });
    const m = html.match(/href="([^"]*track-click[^"]*)"/);
    expect(m).not.toBeNull();
    const destino = new URL(new URL(m![1].replace(/&amp;/g, "&")).searchParams.get("u")!).searchParams;
    expect(destino.get("utm_source")).toBe("promo-lux");
    expect(destino.get("utm_campaign")).toBe("black-friday");
  });

  it("respeita o limite de links reescritos", async () => {
    const many = Array.from({ length: 60 }, (_, i) => `https://site${i}.com/link`).join(" ");
    const { trackedCount, html } = await applyEmailTracking(BASE, RECIPIENT, many, SECRET);
    expect(trackedCount).toBe(50);
    expect((html.match(/track-click/g) ?? []).length).toBe(50);
  });
});