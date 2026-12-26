/**
 * Registro de aviso do navegador (etapa E197 / achado I07-11).
 *
 * O ADR-006 manda o erro/degradacao aparecer no console SO em desenvolvimento:
 * em producao o cliente nao deve receber detalhe tecnico no navegador. Varios
 * pontos chamavam `console.warn` direto, sem essa condicao.
 *
 * Este auxiliar centraliza a regra: em desenvolvimento vai para o console; em
 * producao vai para o coletor da edge `error-report`. O que e enviado e so a
 * mensagem redigida -- o `contexto` e descartado de proposito, porque pode
 * conter identificador de contato ou de organizacao (dado pessoal).
 */
import { reportarErro } from "@/lib/reportarErro";

export function registrarAviso(
  escopo: string,
  erro: unknown,
  contexto?: unknown,
): void {
  if (import.meta.env.DEV) {
    if (contexto === undefined) console.warn(`[${escopo}]`, erro);
    else console.warn(`[${escopo}]`, erro, contexto);
    return;
  }
  void contexto;
  reportarErro("query", { message: `[${escopo}] ${descrever(erro)}` });
}

/**
 * Variante para falha de configuracao, que o usuario ve como alerta de tela.
 * Em desenvolvimento continua em `console.error` (e erro de configuracao,
 * nao aviso) para manter o contrato travado em `validarEnv.test.ts`.
 */
export function registrarFalha(escopo: string, mensagem: string): void;
export function registrarFalha(
  escopo: string,
  mensagem: unknown,
  contexto: unknown,
): void;
export function registrarFalha(
  escopo: string,
  mensagem: unknown,
  contexto?: unknown,
): void {
  if (import.meta.env.DEV) {
    if (contexto === undefined) console.error(escopo, mensagem);
    else console.error(escopo, mensagem, contexto);
    return;
  }
  reportarErro("query", {
    message: `[${escopo}] ${descrever(mensagem)} ${descrever(contexto)}`,
  });
}

function descrever(erro: unknown): string {
  if (erro instanceof Error) return erro.message || erro.name;
  if (typeof erro === "string") return erro;
  if (erro && typeof erro === "object" && "message" in erro) {
    const m = (erro as { message?: unknown }).message;
    if (typeof m === "string") return m;
  }
  return String(erro);
}
