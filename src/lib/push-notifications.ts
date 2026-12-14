/**
 * Web Push do PWA — lado do navegador.
 *
 * `public/sw.js` ja trata `push`/`notificationclick`; aqui ficam os helpers de
 * permissao/assinatura. A gravacao em `push_subscriptions` e feita pelo hook
 * `usePushSubscription` (RLS: cada usuario so ve/grava as proprias linhas).
 *
 * A chave VAPID publica vem do build (`VITE_VAPID_PUBLIC_KEY`). Sem ela o push
 * fica desligado de proposito: nao adianta assinar sem quem possa enviar.
 * A chave privada nunca entra no bundle — ela vive no secret da edge `push-send`.
 */

export type EstadoPush =
  | "indisponivel" // navegador sem PushManager, ou chave VAPID publica ausente
  | "negado" // usuario recusou a permissao
  | "desligado" // suportado e permitido, mas este aparelho nao esta assinado
  | "ligado"; // assinatura ativa neste aparelho

/** Chave VAPID publica (base64url) configurada no build. */
export function chavePublica(): string | null {
  const bruta = import.meta.env.VITE_VAPID_PUBLIC_KEY as string | undefined;
  return bruta && bruta.trim().length > 0 ? bruta.trim() : null;
}

export function pushSuportado(): boolean {
  return (
    typeof navigator !== "undefined" &&
    "serviceWorker" in navigator &&
    typeof window !== "undefined" &&
    "PushManager" in window &&
    "Notification" in window
  );
}

/** Converte a chave VAPID de base64url para o `Uint8Array` que o navegador exige. */
export function urlBase64ParaBytes(base64url: string): BufferSource {
  const normalizado = base64url.replace(/-/g, "+").replace(/_/g, "/");
  const comPadding = normalizado.padEnd(
    normalizado.length + ((4 - (normalizado.length % 4)) % 4),
    "=",
  );
  const binario = atob(comPadding);
  const bytes = new Uint8Array(new ArrayBuffer(binario.length));
  for (let i = 0; i < binario.length; i += 1) bytes[i] = binario.charCodeAt(i);
  return bytes;
}

async function registroSw(): Promise<ServiceWorkerRegistration> {
  return navigator.serviceWorker.ready;
}

/** Estado atual do push neste aparelho (sem pedir permissao). */
export async function lerEstadoPush(): Promise<EstadoPush> {
  if (!pushSuportado() || !chavePublica()) return "indisponivel";
  if (Notification.permission === "denied") return "negado";
  const registro = await registroSw();
  const assinatura = await registro.pushManager.getSubscription();
  return assinatura ? "ligado" : "desligado";
}

export interface AssinaturaPush {
  endpoint: string;
  p256dh: string;
  auth: string;
}

/**
 * Pede permissao, assina e devolve o que precisa ser gravado. Precisa ser
 * chamada a partir de um clique — o navegador exige gesto do usuario.
 */
export async function assinarPush(): Promise<AssinaturaPush | EstadoPush> {
  if (!pushSuportado() || !chavePublica()) return "indisponivel";
  const permissao = await Notification.requestPermission();
  if (permissao !== "granted")
    return permissao === "denied" ? "negado" : "desligado";

  const registro = await registroSw();
  const assinatura =
    (await registro.pushManager.getSubscription()) ??
    (await registro.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ParaBytes(chavePublica()!),
    }));

  const json = assinatura.toJSON();
  const chaves = (json.keys ?? {}) as { p256dh?: string; auth?: string };
  if (!json.endpoint || !chaves.p256dh || !chaves.auth) {
    throw new Error("O navegador devolveu uma assinatura incompleta.");
  }
  return { endpoint: json.endpoint, p256dh: chaves.p256dh, auth: chaves.auth };
}

/** Cancela a assinatura no navegador e devolve o endpoint que saiu. */
export async function cancelarPush(): Promise<string | null> {
  if (!pushSuportado()) return null;
  const registro = await registroSw();
  const assinatura = await registro.pushManager.getSubscription();
  if (!assinatura) return null;
  const endpoint = assinatura.endpoint;
  await assinatura.unsubscribe();
  return endpoint;
}
