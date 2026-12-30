/**
 * E197 (I07-11) — o unico caminho para o erro chegar ao navegador do cliente.
 *
 * O ADR-006 manda registrar erro no console apenas em desenvolvimento. Antes
 * disso cada tela chamava `console.warn`/`console.error` direto, entao o cliente
 * em producao via no DevTools detalhe tecnico (mensagem do banco, nome da
 * tabela, motivo da falha de rede) — e nada chegava ao time para diagnosticar.
 *
 * Este auxiliar troca as duas coisas de lugar: em desenvolvimento escreve no
 * console; em producao nao escreve nada e envia para a edge `error-report`
 * (mesmo coletor de `src/main.tsx`). Nada de dado pessoal: vai so o motivo.
 */

import { reportarErro, type Origem } from "./reportarErro";

/** Escreve no console so em desenvolvimento; em producao envia para o coletor. */
export function avisarNoConsole(
  origem: Origem,
  rotulo: string,
  detalhe: unknown = undefined,
): void {
  if (import.meta.env.DEV) {
    if (detalhe === undefined) {
      console.warn(rotulo);
    } else {
      console.warn(rotulo, detalhe);
    }
    return;
  }
  reportarErro(origem, {
    // O rotulo ja identifica a tela e o passo; o detalhe separado evita que o
    // coletor receba um objeto cru com dado do usuario.
    message: `${rotulo} ${descrever(detalhe)}`.trim(),
  });
}

function descrever(detalhe: unknown): string {
  if (detalhe === undefined || detalhe === null) return "";
  if (typeof detalhe === "string") return detalhe;
  if (detalhe instanceof Error) return detalhe.message;
  if (typeof detalhe === "object" && "message" in detalhe) {
    return String((detalhe as { message: unknown }).message);
  }
  return "";
}