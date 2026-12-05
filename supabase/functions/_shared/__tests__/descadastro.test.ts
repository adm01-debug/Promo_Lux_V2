import { describe, expect, it } from "vitest";
import {
  comRodapeDeDescadastro,
  listUnsubscribeHeaders,
  unsubscribeUrl,
  verifyUnsubscribe,
} from "../descadastro.ts";

const SEGREDO = "segredo-de-teste";
const DESTINATARIO = "3f2504e0-4f89-11d3-9a0c-0305e82c3301";
const BASE = "https://projeto.supabase.co";
// Emitido agora: o link vale 180 dias, entao data fixa antiga venceria.
const AGORA = Math.floor(Date.now() / 1000);

function paramsDoLink(link: string) {
  const url = new URL(link);
  return {
    r: url.searchParams.get("r"),
    t: url.searchParams.get("t"),
    s: url.searchParams.get("s"),
  };
}

describe("unsubscribeUrl", () => {
  it("monta link assinado com o destinatario e a data", async () => {
    const link = await unsubscribeUrl(BASE, DESTINATARIO, SEGREDO, AGORA);
    expect(link.startsWith(`${BASE}/functions/v1/email-unsubscribe?`)).toBe(
      true,
    );
    const p = paramsDoLink(link);
    expect(p.r).toBe(DESTINATARIO);
    expect(p.t).toBe(String(AGORA));
    expect(p.s).toBeTruthy();
  });

  it("assinatura vale para o link emitido", async () => {
    const link = await unsubscribeUrl(BASE, DESTINATARIO, SEGREDO, AGORA);
    const p = paramsDoLink(link);
    expect(await verifyUnsubscribe(DESTINATARIO, p.s, SEGREDO, p.t)).toBe(true);
  });
});

describe("verifyUnsubscribe", () => {
  it("recusa segredo diferente", async () => {
    const link = await unsubscribeUrl(BASE, DESTINATARIO, SEGREDO, AGORA);
    const p = paramsDoLink(link);
    expect(
      await verifyUnsubscribe(DESTINATARIO, p.s, "outro-segredo", p.t),
    ).toBe(false);
  });

  it("recusa tentativa de descadastrar outro endereco", async () => {
    // O atacante tem um link valido dele; trocar o `r` deve invalidar.
    const link = await unsubscribeUrl(BASE, DESTINATARIO, SEGREDO, AGORA);
    const p = paramsDoLink(link);
    const outro = "11111111-1111-1111-1111-111111111111";
    expect(await verifyUnsubscribe(outro, p.s, SEGREDO, p.t)).toBe(false);
  });

  it("recusa link sem data", async () => {
    const link = await unsubscribeUrl(BASE, DESTINATARIO, SEGREDO, AGORA);
    const p = paramsDoLink(link);
    expect(await verifyUnsubscribe(DESTINATARIO, p.s, SEGREDO, null)).toBe(
      false,
    );
  });

  it("recusa link vencido (mais de 180 dias)", async () => {
    const emitidoEm = Math.floor(Date.now() / 1000) - 181 * 24 * 60 * 60;
    const link = await unsubscribeUrl(BASE, DESTINATARIO, SEGREDO, emitidoEm);
    const p = paramsDoLink(link);
    expect(await verifyUnsubscribe(DESTINATARIO, p.s, SEGREDO, p.t)).toBe(
      false,
    );
  });

  it("aceita link emitido dentro do prazo", async () => {
    const emitidoEm = Math.floor(Date.now() / 1000) - 10 * 24 * 60 * 60;
    const link = await unsubscribeUrl(BASE, DESTINATARIO, SEGREDO, emitidoEm);
    const p = paramsDoLink(link);
    expect(await verifyUnsubscribe(DESTINATARIO, p.s, SEGREDO, p.t)).toBe(true);
  });

  it("recusa assinatura ausente", async () => {
    expect(
      await verifyUnsubscribe(DESTINATARIO, null, SEGREDO, "1700000000"),
    ).toBe(false);
  });
});

describe("comRodapeDeDescadastro", () => {
  it("acrescenta o link ao corpo", () => {
    const corpo = comRodapeDeDescadastro(
      "Ola Ana, tudo bem?",
      "https://x/email-unsubscribe?r=1&s=2&t=3",
    );
    expect(corpo).toContain("Ola Ana, tudo bem?");
    expect(corpo).toContain("https://x/email-unsubscribe?r=1&s=2&t=3");
    expect(corpo).toContain("nao receber mais");
  });

  it("nao duplica o rodape num reenvio", () => {
    const link = "https://x/email-unsubscribe?r=1&s=2&t=3";
    const umaVez = comRodapeDeDescadastro("corpo", link);
    const duasVezes = comRodapeDeDescadastro(umaVez, link);
    // Reaplicar nao acrescenta outro rodape.
    expect(duasVezes).toBe(umaVez);
  });
});

describe("listUnsubscribeHeaders", () => {
  it("emite os dois cabecalhos exigidos", () => {
    const h = listUnsubscribeHeaders("https://x/u?r=1");
    expect(h).toEqual([
      "List-Unsubscribe: <https://x/u?r=1>",
      "List-Unsubscribe-Post: List-Unsubscribe=One-Click",
    ]);
  });

  it("inclui mailto quando houver", () => {
    const h = listUnsubscribeHeaders("https://x/u?r=1", "contato@empresa.com");
    expect(h[0]).toContain("<mailto:contato@empresa.com?subject=unsubscribe>");
  });
});
