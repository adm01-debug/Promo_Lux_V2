/**
 * Configuracao unica do provedor de LLM.
 *
 * Etapa AFL7: o modelo e o endpoint estavam fixos em seis edge functions
 * (`google/gemini-2.5-flash` no gateway da Lovable). Isso impedia usar outro
 * provedor — inclusive um modelo local via Ollama — sem editar codigo e
 * redeployar. Aqui o provedor passa a ser dado de ambiente:
 *
 *   AI_BASE_URL  endpoint de chat completions (padrao: gateway da Lovable)
 *   AI_MODEL     identificador do modelo (padrao: google/gemini-2.5-flash)
 *   AI_API_KEY   chave do provedor (fallback: LOVABLE_API_KEY)
 *
 * Sem nenhuma variavel definida o comportamento e identico ao anterior, entao a
 * troca de provedor e sempre reversivel por ambiente, sem mudanca de codigo.
 */

export const LLM_ENDPOINT_PADRAO = "https://ai.gateway.lovable.dev/v1/chat/completions";
export const LLM_MODELO_PADRAO = "google/gemini-2.5-flash";

export type LerEnv = (nome: string) => string | undefined;

export interface ConfigLlm {
  endpoint: string;
  modelo: string;
  chave: string | undefined;
}

function lerEnvPadrao(nome: string): string | undefined {
  const deno = (globalThis as { Deno?: { env?: { get(n: string): string | undefined } } }).Deno;
  return deno?.env?.get(nome);
}

export function resolverConfigLlm(ler: LerEnv = lerEnvPadrao): ConfigLlm {
  const endpoint = (ler("AI_BASE_URL") ?? "").trim() || LLM_ENDPOINT_PADRAO;

  // Um endpoint malformado derrubaria a funcao inteira em producao; falhar cedo
  // com mensagem clara poupa o diagnostico.
  if (!/^https?:\/\/\S+$/i.test(endpoint)) {
    throw new Error(`AI_BASE_URL invalida (precisa ser http/https): ${endpoint}`);
  }

  const modelo = (ler("AI_MODEL") ?? "").trim() || LLM_MODELO_PADRAO;
  const chave =
    (ler("AI_API_KEY") ?? "").trim() ||
    (ler("LOVABLE_API_KEY") ?? "").trim() ||
    undefined;

  return { endpoint, modelo, chave };
}

/**
 * Endpoint da sonda de saude. O gateway da Lovable expoe `/health`; qualquer
 * outro provedor (Ollama, OpenAI-compativel) e sondado na raiz da origem, que
 * responde mesmo quando a rota de chat exige POST.
 */
export function urlDeSonda(endpoint: string): string {
  const u = new URL(endpoint);
  if (u.hostname === "ai.gateway.lovable.dev") return `${u.origin}/health`;
  return `${u.origin}/`;
}