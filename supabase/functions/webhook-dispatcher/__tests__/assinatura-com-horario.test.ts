import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { createHmac } from "node:crypto";

/**
 * GUARDA DA ASSINATURA DE WEBHOOK (A-077).
 *
 * A assinatura v1 cobre só o corpo: uma entrega capturada hoje continua válida
 * para sempre e pode ser reenviada como nova. A V2 assina
 * `<timestamp>.<corpo>`, então quem recebe recusa o que estiver fora da sua
 * janela. Os dois cabeçalhos vão juntos enquanto durar a transição — tirar a v1
 * quebraria a verificação de quem já integrou.
 */
const fonte = readFileSync(new URL("../index.ts", import.meta.url), "utf8");

describe("entrega de webhook vai assinada com horário (A-077)", () => {
  it("os três cabeçalhos de assinatura viajam juntos", () => {
    expect(fonte).toContain('"X-Webhook-Signature": `sha256=${signature}`');
    expect(fonte).toContain('"X-Webhook-Timestamp": timestampDaAssinatura');
    expect(fonte).toContain(
      '"X-Webhook-Signature-V2": `t=${timestampDaAssinatura},v1=${assinaturaV2}`',
    );
  });

  it("a V2 assina timestamp e corpo, não só o corpo", () => {
    expect(fonte).toContain("`${timestampDaAssinatura}.${payloadStr}`");
  });

  it("o formato é o que o guia manda o cliente verificar", () => {
    const secret = "segredo-de-teste";
    const corpo = '{"event":"companies.insert"}';
    const t = "1766000000";
    const esperado = createHmac("sha256", secret).update(`${t}.${corpo}`).digest("hex");
    const cabecalho = `t=${t},v1=${esperado}`;

    const partes = Object.fromEntries(cabecalho.split(",").map((p) => p.split("=", 2)));
    expect(partes.t).toBe(t);
    // A conta do guia (dois `update`, um com o prefixo e outro com o corpo cru)
    // tem de bater com a do envio (uma string só).
    const recalculado = createHmac("sha256", secret)
      .update(`${partes.t}.`)
      .update(Buffer.from(corpo))
      .digest("hex");
    expect(recalculado).toBe(partes.v1);
  });

  it("o guia e a tela documentam a V2", () => {
    const guia = readFileSync(new URL("../../../../docs/webhooks.md", import.meta.url), "utf8");
    expect(guia).toContain("X-Webhook-Signature-V2");
    expect(guia).toContain("X-Webhook-Timestamp");
    const tela = readFileSync(
      new URL("../../../../src/components/lux/integrations/ApiDocsCard.tsx", import.meta.url),
      "utf8",
    );
    expect(tela).toContain("X-Webhook-Signature-V2");
  });
});
