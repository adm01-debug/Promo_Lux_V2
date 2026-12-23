/**
 * Carrega o Turnstile (verificação antirrobô da Cloudflare) sob demanda.
 *
 * A-021: a trava de tentativas (`auth-rate-limit`) é chamada pela tela, então um
 * robô que fala direto com o serviço de login a pulava. Com o CAPTCHA do Supabase
 * Auth ligado, quem recusa é o próprio serviço de login; a tela só obtém o
 * comprovante. Sem `VITE_TURNSTILE_SITE_KEY` nada é carregado nem exigido.
 *
 * Ordem de ativação: primeiro publicar o site com a chave, depois ligar o CAPTCHA
 * no Supabase. O contrário tranca todo mundo para fora.
 */
const SCRIPT_URL = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

export interface TurnstileOptions {
  sitekey: string;
  language?: string;
  appearance?: "always" | "execute" | "interaction-only";
  callback: (token: string) => void;
  "expired-callback": () => void;
  "error-callback": () => boolean | void;
}

export interface TurnstileApi {
  render: (el: HTMLElement, options: TurnstileOptions) => string | null | undefined;
  reset: (widgetId: string) => void;
  remove: (widgetId: string) => void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

/** Chave pública do site, ou `null` quando a verificação está desligada. */
export function chaveTurnstile(): string | null {
  return import.meta.env.VITE_TURNSTILE_SITE_KEY?.trim() || null;
}

let carregando: Promise<TurnstileApi> | null = null;

export function carregarTurnstile(): Promise<TurnstileApi> {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  carregando ??= new Promise<TurnstileApi>((resolve, reject) => {
    const script = document.createElement("script");
    const falhar = () => {
      carregando = null; // permite tentar de novo
      script.remove();
      reject(new Error("Turnstile não carregou"));
    };
    script.src = SCRIPT_URL;
    script.async = true;
    script.onload = () => (window.turnstile ? resolve(window.turnstile) : falhar());
    script.onerror = falhar;
    document.head.appendChild(script);
  });
  return carregando;
}
