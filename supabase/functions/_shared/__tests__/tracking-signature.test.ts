import { describe, expect, it } from "vitest";
import {
  TRACKING_MAX_AGE_SECONDS,
  signTrackingParams,
  trackingIssuedAt,
  verifyTrackingParams,
} from "../tracking-signature.ts";

const SECRET = "test-secret";
const RECIPIENT = "11111111-1111-1111-1111-111111111111";

describe("tracking-signature", () => {
  it("round-trips a click URL", async () => {
    const url = "https://empresa.com/promo";
    const sig = await signTrackingParams(RECIPIENT, url, SECRET);
    expect(await verifyTrackingParams(RECIPIENT, url, sig, SECRET)).toBe(true);
  });

  it("round-trips an open pixel (null url)", async () => {
    const sig = await signTrackingParams(RECIPIENT, null, SECRET);
    expect(await verifyTrackingParams(RECIPIENT, null, sig, SECRET)).toBe(true);
  });

  it("rejects a tampered url", async () => {
    const sig = await signTrackingParams(RECIPIENT, "https://empresa.com/promo", SECRET);
    expect(await verifyTrackingParams(RECIPIENT, "https://evil.example/phish", sig, SECRET)).toBe(false);
  });

  it("rejects a signature minted for a different recipient", async () => {
    const url = "https://empresa.com/promo";
    const sig = await signTrackingParams(RECIPIENT, url, SECRET);
    expect(await verifyTrackingParams("22222222-2222-2222-2222-222222222222", url, sig, SECRET)).toBe(false);
  });

  it("rejects a signature minted with a different secret", async () => {
    const url = "https://empresa.com/promo";
    const sig = await signTrackingParams(RECIPIENT, url, SECRET);
    expect(await verifyTrackingParams(RECIPIENT, url, sig, "other-secret")).toBe(false);
  });

  it("rejects a missing signature", async () => {
    expect(await verifyTrackingParams(RECIPIENT, "https://empresa.com", null, SECRET)).toBe(false);
  });

  it("rejects an empty-string signature", async () => {
    expect(await verifyTrackingParams(RECIPIENT, "https://empresa.com", "", SECRET)).toBe(false);
  });

  it("distinguishes a click signature from an open signature for the same recipient", async () => {
    const openSig = await signTrackingParams(RECIPIENT, null, SECRET);
    expect(await verifyTrackingParams(RECIPIENT, "https://empresa.com", openSig, SECRET)).toBe(false);
  });
  // --- Etapa 163: prazo de validade da assinatura (achado G17-6) ---

  it("aceita assinatura com data dentro do prazo", async () => {
    const t = trackingIssuedAt();
    const sig = await signTrackingParams(RECIPIENT, "https://empresa.com", SECRET, t);
    expect(await verifyTrackingParams(RECIPIENT, "https://empresa.com", sig, SECRET, t)).toBe(true);
  });

  it("recusa assinatura emitida alem do prazo", async () => {
    const agora = Date.now();
    const velho = trackingIssuedAt(agora) - TRACKING_MAX_AGE_SECONDS - 1;
    const sig = await signTrackingParams(RECIPIENT, "https://empresa.com", SECRET, velho);
    expect(await verifyTrackingParams(RECIPIENT, "https://empresa.com", sig, SECRET, velho, agora)).toBe(false);
  });

  it("aceita assinatura no ultimo dia do prazo", async () => {
    const agora = Date.now();
    const limite = trackingIssuedAt(agora) - TRACKING_MAX_AGE_SECONDS + 60;
    const sig = await signTrackingParams(RECIPIENT, "https://empresa.com", SECRET, limite);
    expect(await verifyTrackingParams(RECIPIENT, "https://empresa.com", sig, SECRET, limite, agora)).toBe(true);
  });

  it("recusa data no futuro alem da tolerancia de relogio", async () => {
    const agora = Date.now();
    const futuro = trackingIssuedAt(agora) + 3 * 24 * 60 * 60;
    const sig = await signTrackingParams(RECIPIENT, "https://empresa.com", SECRET, futuro);
    expect(await verifyTrackingParams(RECIPIENT, "https://empresa.com", sig, SECRET, futuro, agora)).toBe(false);
  });

  it("recusa troca da data mantendo a assinatura (a data entra na mensagem)", async () => {
    const t = trackingIssuedAt();
    const sig = await signTrackingParams(RECIPIENT, "https://empresa.com", SECRET, t);
    expect(await verifyTrackingParams(RECIPIENT, "https://empresa.com", sig, SECRET, t - 10)).toBe(false);
  });

  it("janela de transicao: link antigo (sem data) continua aceito", async () => {
    const sig = await signTrackingParams(RECIPIENT, "https://empresa.com", SECRET);
    expect(await verifyTrackingParams(RECIPIENT, "https://empresa.com", sig, SECRET, null)).toBe(true);
    expect(await verifyTrackingParams(RECIPIENT, "https://empresa.com", sig, SECRET, "")).toBe(true);
  });

  it("`t` nao numerico cai no formato legado em vez de passar", async () => {
    const t = trackingIssuedAt();
    const sig = await signTrackingParams(RECIPIENT, "https://empresa.com", SECRET, t);
    expect(await verifyTrackingParams(RECIPIENT, "https://empresa.com", sig, SECRET, "ontem")).toBe(false);
  });
});
