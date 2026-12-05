// Link de descadastro (unsubscribe) por destinatario.
//
// Achado (reverificacao 2026-12-05, item 33): todo e-mail de campanha saia
// sem forma de o contato pedir para parar. Faltavam tres coisas:
//   1. rodape com link de descadastro no corpo;
//   2. o cabecalho `List-Unsubscribe` (exigencia dos provedores desde fev/2024
//      para remetentes em massa — sem ele, Gmail/Outlook passam a marcar como
//      spam ate rejeitar);
//   3. uma rota publica que de fato registre a supressao.
//
// A URL usa a mesma assinatura HMAC do tracking (`_shared/tracking-signature.ts`),
// assinando o destinatario em lugar da URL, com `t` e prazo. Assim a rota nao
// aceita "descadastrar" um e-mail de outra pessoa: sem o segredo do servidor
// nao se fabrica um link valido.
import {
  signTrackingParams,
  trackingIssuedAt,
  verifyTrackingParams,
} from "./tracking-signature.ts";

/** Caminho publico do descadastro (uma edge function). */
export const UNSUBSCRIBE_PATH = "/functions/v1/email-unsubscribe";

/**
 * Validade do link de descadastro: 180 dias. E o dobro da janela dos links de
 * clique porque um e-mail pode ficar arquivado e ser aberto meses depois — e
 * recusar o descadastro de quem abriu um e-mail velho e pior do que aceita-lo.
 */
export const UNSUBSCRIBE_MAX_AGE_SECONDS = 180 * 24 * 60 * 60;

/** Valor assinado de um link de descadastro (o "u" da assinatura). */
export const UNSUBSCRIBE_TARGET = "unsubscribe";

/** Monta a URL publica de descadastro assinada para um destinatario. */
export async function unsubscribeUrl(
  basePublicUrl: string,
  recipientId: string,
  secret: string,
  issuedAt: number = trackingIssuedAt(),
): Promise<string> {
  const sig = await signTrackingParams(
    recipientId,
    UNSUBSCRIBE_TARGET,
    secret,
    issuedAt,
  );
  return `${basePublicUrl}${UNSUBSCRIBE_PATH}?r=${encodeURIComponent(recipientId)}&t=${issuedAt}&s=${encodeURIComponent(sig)}`;
}

/**
 * Confere a assinatura de um link de descadastro. `t` ausente (link antigo)
 * nao existe aqui: o recurso nasceu com data, entao link sem `t` e invalido.
 */
export async function verifyUnsubscribe(
  recipientId: string,
  signature: string | null,
  secret: string,
  issuedAt: string | null,
): Promise<boolean> {
  if (!issuedAt) return false;
  const emitidoEm = Number(issuedAt);
  if (!Number.isFinite(emitidoEm) || emitidoEm <= 0) return false;
  const idadeSegundos = trackingIssuedAt() - emitidoEm;
  if (idadeSegundos > UNSUBSCRIBE_MAX_AGE_SECONDS) return false;
  return verifyTrackingParams(
    recipientId,
    UNSUBSCRIBE_TARGET,
    signature,
    secret,
    issuedAt,
  );
}

// Texto do rodape. Curto de proposito: rodape longo em e-mail de prospeccao
// B2B derruba resposta. O que a lei (LGPD art. 18, §2) e os provedores exigem
// e que a revogacao do consentimento esteja disponivel, nao que seja verbosa.
const RODAPE_TEXTO =
  "\n\n--\nVoce recebeu este e-mail porque seu contato esta em nossa base de prospeccao.\n" +
  "Para nao receber mais mensagens, acesse: ";

/**
 * Acrescenta o rodape com o link de descadastro ao corpo em texto puro.
 * Idempotente: se o corpo ja tem o rodape, devolve como esta (reenvio nao
 * duplica).
 */
export function comRodapeDeDescadastro(corpo: string, link: string): string {
  if (corpo.includes(UNSUBSCRIBE_PATH) || (link && corpo.includes(link)))
    return corpo;
  return `${corpo}${RODAPE_TEXTO}${link}`;
}

/** Cabeçalhos `List-Unsubscribe` (RFC 2369 / RFC 8058). */
export function listUnsubscribeHeaders(
  link: string,
  mailto?: string,
): string[] {
  const valores = [`<${link}>`];
  if (mailto) valores.push(`<mailto:${mailto}?subject=unsubscribe>`);
  return [
    `List-Unsubscribe: ${valores.join(", ")}`,
    `List-Unsubscribe-Post: List-Unsubscribe=One-Click`,
  ];
}
