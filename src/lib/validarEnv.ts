/**
 * Validacao das variaveis de ambiente exigidas na inicializacao do site.
 *
 * O cliente Supabase gerado pela Lovable (src/integrations/supabase/client.ts)
 * nao tem fallback: se uma das variaveis faltar, createClient recebe undefined
 * e a aplicacao morre com erro de baixo nivel ? tela branca, sem dizer o que
 * configurar. Este modulo roda em src/main.tsx antes de montar a aplicacao e
 * troca esse erro obscuro por uma mensagem legivel.
 *
 * Valida apenas a PRESENCA, nunca o conteudo: o ambiente de teste usa valores
 * de exemplo em .env.test.
 */

import { registrarDiagnostico } from "@/lib/registrarDiagnostico";

export interface EnvLike {
  readonly VITE_SUPABASE_URL?: string;
  readonly VITE_SUPABASE_PUBLISHABLE_KEY?: string;
  readonly VITE_SUPABASE_PROJECT_ID?: string;
}

export const VARIAVEIS_OBRIGATORIAS = [
  "VITE_SUPABASE_URL",
  "VITE_SUPABASE_PUBLISHABLE_KEY",
  "VITE_SUPABASE_PROJECT_ID",
] as const;

export type VariavelObrigatoria = (typeof VARIAVEIS_OBRIGATORIAS)[number];

const ONDE_CORRIGIR: Record<VariavelObrigatoria, string> = {
  VITE_SUPABASE_URL: "URL do projeto Supabase (ex.: https://<ref>.supabase.co)",
  VITE_SUPABASE_PUBLISHABLE_KEY:
    "chave publica (anon/publishable) do projeto Supabase",
  VITE_SUPABASE_PROJECT_ID:
    "identificador do projeto Supabase (o <ref> da URL)",
};

/** Lista as variaveis ausentes ou em branco. Puro ? nao lanca. */
export function variaveisAusentes(env: EnvLike): VariavelObrigatoria[] {
  return VARIAVEIS_OBRIGATORIAS.filter((nome) => {
    const valor = env[nome];
    return typeof valor !== "string" || valor.trim() === "";
  });
}

/** Monta o texto exibido ao usuario quando a configuracao esta incompleta. */
export function mensagemConfiguracaoAusente(
  ausentes: VariavelObrigatoria[],
): string {
  const linhas = ausentes
    .map((nome) => "  - " + nome + ": " + ONDE_CORRIGIR[nome])
    .join("\n");
  return [
    "O aplicativo nao conseguiu iniciar: faltam variaveis de ambiente.",
    "",
    linhas,
    "",
    "Em desenvolvimento, crie um arquivo .env na raiz com os tres valores acima.",
    "Em producao, configure-as no painel do provedor de hospedagem e refaca o deploy.",
  ].join("\n");
}

/**
 * Garante que a configuracao esta completa. Devolve a lista de ausentes (vazia
 * quando esta tudo certo) para quem quiser so registrar um aviso.
 */
export function validarEnvNaInicializacao(env: EnvLike): VariavelObrigatoria[] {
  const ausentes = variaveisAusentes(env);
  if (ausentes.length === 0) return ausentes;

  const mensagem = mensagemConfiguracaoAusente(ausentes);
  // E197: em produção a mensagem de configuração não vai ao console do cliente.
  registrarDiagnostico("Configuracao", mensagem, "error", { reportar: false });

  const raiz =
    typeof document !== "undefined" ? document.getElementById("root") : null;
  if (raiz) {
    raiz.innerHTML = "";
    const caixa = document.createElement("div");
    caixa.setAttribute("role", "alert");
    caixa.style.cssText =
      "max-width:44rem;margin:4rem auto;padding:1.5rem;border:1px solid #f0a;" +
      "border-radius:0.75rem;font-family:system-ui,sans-serif;line-height:1.5;" +
      "white-space:pre-wrap;color:#111";
    caixa.textContent = mensagem;
    raiz.appendChild(caixa);
  }

  return ausentes;
}
