/**
 * Auxiliar unico para o diagnostico do navegador (E197 / I07-11 / ADR-006).
 *
 * Regra: o cliente nunca ve detalhe tecnico no console de producao. Em
 * desenvolvimento tudo vai para o console; em producao o console fica quieto e
 * o erro segue para `reportarErro` (edge `error-report`), que e onde a equipe
 * consegue olhar depois.
 *
 * Nao envie dado pessoal: so mensagem tecnica, identificador e erro.
 */

import { reportarErro } from "@/lib/reportarErro";

type Origem = Parameters<typeof reportarErro>[0];

const ROTULO = "[lush]";

export interface RegistrarDiagnosticoOptions {
  /**
   * Envia para `reportarErro` tambem quando o erro e esperado/recuperavel
   * (ex.: fallback que funcionou). Padrao: so envia se o erro existir.
   */
  reportar?: boolean;
}

function formatar(escopo: string, ...detalhes: unknown[]): unknown[] {
  return [`${ROTULO}${escopo}`, ...detalhes];
}

/** Aviso de fluxo recuperavel: aparece no console so em desenvolvimento. */
export function avisarDiagnostico(
  escopo: string,
  ...detalhes: unknown[]
): void {
  if (import.meta.env.DEV) {
    console.warn(...formatar(escopo, ...detalhes));
  }
}

/**
 * Erro que interessa acompanhar. Em desenvolvimento vai ao console; em
 * producao vai para `reportarErro`.
 */
export function registrarDiagnostico(
  escopo: string,
  erro: unknown,
  origem: Origem = "error",
  opcoes: RegistrarDiagnosticoOptions = {},
): void {
  if (import.meta.env.DEV) {
    console.error(...formatar(escopo, erro));
  }
  if (opcoes.reportar ?? erro !== undefined) {
    void reportarErro(origem, erro);
  }
}

/** Zera o contador do envio — usado por teste. */
export { resetarEnvioDeErros } from "@/lib/reportarErro";