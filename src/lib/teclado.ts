import type { KeyboardEvent } from "react";

/**
 * A-092 / E090: transforma um bloco clicável (linha, cartão, item de lista)
 * em algo que também abre pelo teclado. Enter e Espaço disparam a mesma ação
 * do clique, sem quebrar quem já navega entre controles internos.
 */
export function aoTeclarAbrir(abrir: () => void) {
  return (evento: KeyboardEvent<HTMLElement>) => {
    if (evento.target !== evento.currentTarget) return;
    if (evento.key !== "Enter" && evento.key !== " ") return;
    evento.preventDefault();
    abrir();
  };
}
