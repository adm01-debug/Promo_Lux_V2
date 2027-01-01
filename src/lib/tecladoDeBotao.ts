import type { KeyboardEvent } from "react";

/**
 * E090 / A-092: teclado nos blocos clicáveis.
 *
 * Elemento que não é `<button>` mas abre algo com clique precisa do mesmo
 * comportamento pelo teclado: `role="button"`, `tabIndex={0}` e abrir com
 * Enter ou Espaço. O Espaço não pode rolar a página.
 */
export function tecladoComoBotao(acao: () => void) {
  return (evento: KeyboardEvent<HTMLElement>) => {
    // Tecla num controle de dentro (botão, caixa de seleção) é dele, não do bloco.
    if (evento.target !== evento.currentTarget) return;
    if (
      evento.key !== "Enter" &&
      evento.key !== " " &&
      evento.key !== "Spacebar"
    )
      return;
    // O cartão do negócio vive dentro de um arrastável: o teclado não deve
    // iniciar arraste nem vazar para o elemento pai.
    evento.preventDefault();
    evento.stopPropagation();
    acao();
  };
}
