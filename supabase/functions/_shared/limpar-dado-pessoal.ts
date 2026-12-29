/**
 * Limpeza de dado pessoal nos registros tecnicos das edge functions (E178 /
 * F01-AFL11).
 *
 * O plano de conformidade prometia que telefone e e-mail de cliente nao
 * ficassem em log, mas nada filtrava a mensagem antes de gravar: uma linha
 * como `erro ao contatar fulano@empresa.com` levava o dado para o painel de log
 * do Supabase, que tem retencao propria e nao pertence a RLS da tabela.
 *
 * Escopo deliberadamente estreito (o plano manda nao reescrever todos os logs
 * nem tocar na trilha de auditoria): mascarar e-mail, telefone, CPF/CNPJ de
 * pessoa fisica e token/segredo em QUALQUER texto que va para o console.
 *
 * O mascaramento preserva o formato, para o log continuar util:
 *   fulano@empresa.com  -> f***@e***.com
 *   (41) 99999-0000     -> (41) 9****-****
 *   123.456.789-09      -> ***.***.***-09
 *   12.345.678/0001-90  -> ***.***.*** - ****-90
 */

const MASCARA_EMAIL = /\b([A-Za-z0-9._%+-])[A-Za-z0-9._%+-]*(@)([A-Za-z0-9])[A-Za-z0-9-]*(\.[A-Za-z]{2,})\b/g;

/** Telefone brasileiro com DDD, com ou sem +55, aceitando espaco, ponto, hifen e parenteses. */
const MASCARA_TELEFONE = /(\+?55[\s.-]?)?(\(?\d{2}\)?[\s.-]?)(9?\d{4})[\s.-]?(\d{4})\b/g;

/** CPF pontuado: 123.456.789-09 */
const MASCARA_CPF = /\b\d{3}\.\d{3}\.\d{3}-(\d{2})\b/g;

/** CNPJ pontuado: 12.345.678/0001-90 */
const MASCARA_CNPJ = /\b\d{2}\.\d{3}\.\d{3}\/\d{4}-(\d{2})\b/g;

/** Token/segredo em texto: `Bearer abc`, `apikey=xyz`, `token: abc`, `sk_live_...`. */
const MASCARA_TOKEN =
  /\b(Bearer|Basic)\s+[A-Za-z0-9._~+/=-]{8,}|\b(sk|pk|sbp|ghp|gho|xox[baprs])_[A-Za-z0-9_-]{8,}|\b(?:apikey|api_key|access_token|refresh_token|password|senha|secret)\s*[:=]\s*["']?[A-Za-z0-9._~+/=-]{6,}/gi;

export interface LimparDadoPessoalOptions {
  /** Desliga o mascaramento de telefone (util em id numerico longo). */
  telefone?: boolean;
}

/** Aplica todas as mascaras a um texto. Texto curto sai igual (nao ha o que mascarar). */
export function limparDadoPessoal(
  texto: string,
  opcoes: LimparDadoPessoalOptions = {},
): string {
  if (!texto || texto.length < 8) return texto;
  let saida = texto
    .replace(MASCARA_EMAIL, "$1***$2$3***$4")
    .replace(MASCARA_CPF, "***.***.***-$1")
    .replace(MASCARA_CNPJ, "***.***.***/****-$1")
    .replace(MASCARA_TOKEN, (achado) => {
      const [prefixo] = achado.split(/[\s:=]/);
      return `${prefixo}:***`;
    });
  if (opcoes.telefone !== false) {
    saida = saida.replace(MASCARA_TELEFONE, (achado, ddi, ddd, inicio, fim) =>
      `${ddi ?? ""}${ddd}${String(inicio).slice(0, 1)}****-****`,
    );
  }
  return saida;
}

/**
 * Versao para qualquer valor: percorre objeto/array raso e limpa as strings.
 * Profundidade maxima 4 e sem ciclo, para nunca travar a requisicao.
 */
export function limparDadoPessoalProfundo(valor: unknown, nivel = 0): unknown {
  if (nivel > 4) return valor;
  if (typeof valor === "string") return limparDadoPessoal(valor);
  if (Array.isArray(valor)) {
    return valor.map((item) => limparDadoPessoalProfundo(item, nivel + 1));
  }
  if (valor && typeof valor === "object") {
    const origem = valor as Record<string, unknown>;
    const saida: Record<string, unknown> = {};
    for (const [chave, item] of Object.entries(origem)) {
      saida[chave] = limparDadoPessoalProfundo(item, nivel + 1);
    }
    return saida;
  }
  return valor;
}