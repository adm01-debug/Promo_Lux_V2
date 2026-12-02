// Assinatura HMAC para links de tracking (track-click/track-open).
//
// track-click fazia 302 para qualquer `u` http(s) sem vínculo criptográfico
// com o destinatário — um atacante podia montar
// `.../track-click?u=https://phishing.example&r=<uuid qualquer>` e obter um
// redirect confiável a partir do domínio do Supabase do projeto (open
// redirect). Este módulo define o contrato que qualquer gerador de link de
// tracking (ex.: campaign-dispatch, quando enviar emails reais) deve seguir:
// assinar `recipientId` + `url` com um segredo do servidor, e as edge
// functions públicas verificam a assinatura antes de agir.
const ENCODER = new TextEncoder();

// Etapa 163 (achado G17-6): a assinatura cobria so (destinatario, URL) — sem
// data, um link de tracking valia para sempre. Agora a data de emissao entra
// na mensagem assinada (parametro `t` do link) e a verificacao recusa
// assinatura mais velha que TRACKING_MAX_AGE_SECONDS.
//
// JANELA DE TRANSICAO (obrigatoria): os emails ja enviados carregam links sem
// `t`. Esses continuam aceitos pelo formato antigo — sem data nao ha prazo a
// conferir. Quando nao houver mais campanha viva com link antigo em
// circulacao, apagar o caminho legado de `payloadFor`/`verifyTrackingParams`.

/** Prazo de validade da assinatura de um link de tracking: 90 dias. */
export const TRACKING_MAX_AGE_SECONDS = 90 * 24 * 60 * 60;

// Relogio do cliente/servidor pode divergir; 1 dia de tolerancia para frente.
const TRACKING_CLOCK_SKEW_SECONDS = 24 * 60 * 60;

function toHex(bytes: ArrayBuffer): string {
  return Array.from(new Uint8Array(bytes)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

function payloadFor(recipientId: string, url: string | null, issuedAt: number | null): string {
  const base = `${recipientId}:${url ?? ""}`;
  return issuedAt === null ? base : `${base}:${issuedAt}`;
}

/** Data de emissao a gravar no link (segundos desde a epoca). */
export function trackingIssuedAt(now: number = Date.now()): number {
  return Math.floor(now / 1000);
}

// `t` chega da query string: so inteiro positivo conta como data.
function parseIssuedAt(raw: string | number | null | undefined): number | null {
  if (raw === null || raw === undefined || raw === "") return null;
  const n = typeof raw === "number" ? raw : Number(raw);
  return Number.isInteger(n) && n > 0 ? n : null;
}

async function hmacHex(secret: string, payload: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    ENCODER.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, ENCODER.encode(payload));
  return toHex(sig);
}

/**
 * Gera a assinatura para um link de tracking. `url` é `null` para o pixel de
 * open. `issuedAt` (segundos desde a epoca) entra na mensagem assinada e deve
 * viajar no link como `t` — sem ele a assinatura sai no formato legado, sem
 * prazo de validade.
 */
export async function signTrackingParams(
  recipientId: string,
  url: string | null,
  secret: string,
  issuedAt: number | null = null,
): Promise<string> {
  return hmacHex(secret, payloadFor(recipientId, url, parseIssuedAt(issuedAt)));
}

function timingSafeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/**
 * Verifica a assinatura de um link de tracking recebido. `issuedAt` e o valor
 * cru do parametro `t`; quando vem preenchido, a data entra na conferencia e a
 * assinatura e recusada depois de TRACKING_MAX_AGE_SECONDS. Quando vem vazio,
 * vale o formato legado (janela de transicao dos emails ja enviados).
 */
export async function verifyTrackingParams(
  recipientId: string,
  url: string | null,
  signature: string | null,
  secret: string,
  issuedAt: string | number | null = null,
  now: number = Date.now(),
): Promise<boolean> {
  if (!signature) return false;
  const emitidoEm = parseIssuedAt(issuedAt);
  if (emitidoEm !== null) {
    const agora = Math.floor(now / 1000);
    if (agora - emitidoEm > TRACKING_MAX_AGE_SECONDS) return false;
    if (emitidoEm - agora > TRACKING_CLOCK_SKEW_SECONDS) return false;
  }
  const expected = await hmacHex(secret, payloadFor(recipientId, url, emitidoEm));
  return timingSafeEqualHex(expected, signature);
}
