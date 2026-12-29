/**
 * Envio de erro nao tratado do navegador para a edge `error-report` (etapa 291).
 *
 * Antes disso `src/main.tsx` so escrevia no console: um usuario com tela branca
 * nao deixava rastro nenhum, e o problema so aparecia se ele reclamase. O plano
 * pedia "instalar monitoramento de erro", que implicaria contratar fornecedor e
 * cadastrar chave; esta implementacao usa o proprio Supabase (tabela
 * `client_error_reports`, RLS ligada, escrita so pela edge com service_role).
 *
 * Regras que evitam transformar o coletor em problema:
 *   - nunca lanca: qualquer falha aqui e silenciosa, o app sempre segue;
 *   - no maximo 5 envios por carregamento e 1 por segundo, para erro em laco;
 *   - so funciona em producao (`import.meta.env.PROD`) — em dev o console basta.
 */

const MAX_ENVIOS_POR_SESSAO = 5;
const INTERVALO_MINIMO_MS = 1000;

export type Origem = "error" | "unhandledrejection" | "react" | "query";

let enviados = 0;
let ultimoEnvio = 0;

/** Extrai mensagem e stack de qualquer coisa que o `catch`/listener entregue. */
export function descreverErro(erro: unknown): { message: string; stack?: string } {
  if (erro instanceof Error) {
    return { message: erro.message || erro.name || "Error", stack: erro.stack };
  }
  if (typeof erro === "string") return { message: erro };
  if (erro && typeof erro === "object") {
    const objeto = erro as { message?: unknown; stack?: unknown };
    const message = typeof objeto.message === "string" ? objeto.message : null;
    const stack = typeof objeto.stack === "string" ? objeto.stack : undefined;
    if (message) return { message, stack };
    try {
      return { message: JSON.stringify(erro).slice(0, 500) };
    } catch {
      return { message: String(erro) };
    }
  }
  return { message: String(erro) };
}

export interface ReportarErroOptions {
  /** Permite enviar mesmo fora de producao (usado por teste). */
  forcar?: boolean;
  fetchImpl?: typeof fetch;
  agora?: () => number;
}

/** Envia (fire-and-forget). Retorna `true` quando a requisicao foi disparada. */
export function reportarErro(
  origem: Origem,
  erro: unknown,
  opcoes: ReportarErroOptions = {},
): boolean {
  try {
    const { forcar = false, fetchImpl, agora = Date.now } = opcoes;
    if (!forcar && !import.meta.env.PROD) return false;
    if (enviados >= MAX_ENVIOS_POR_SESSAO) return false;

    const agoraMs = agora();
    if (agoraMs - ultimoEnvio < INTERVALO_MINIMO_MS) return false;
    ultimoEnvio = agoraMs;
    enviados += 1;

    const url = import.meta.env.VITE_SUPABASE_URL;
    const chave = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;
    if (!url || !chave) return false;

    const { message, stack } = descreverErro(erro);
    const enviar = fetchImpl ?? fetch;

    void enviar(`${url}/functions/v1/error-report`, {
      method: "POST",
      keepalive: true,
      headers: {
        "Content-Type": "application/json",
        apikey: chave,
        Authorization: `Bearer ${chave}`,
      },
      body: JSON.stringify({
        message,
        stack,
        origem,
        url: typeof location !== "undefined" ? location.href : undefined,
        user_agent: typeof navigator !== "undefined" ? navigator.userAgent : undefined,
      }),
    }).catch(() => {
      // Coletor indisponivel nunca pode derrubar o app.
    });

    return true;
  } catch {
    return false;
  }
}

/** Zera o contador — usado por teste. */
export function resetarEnvioDeErros(): void {
  enviados = 0;
  ultimoEnvio = 0;
}