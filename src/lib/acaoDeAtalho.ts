import { useEffect, useRef } from "react";
import type { View } from "@/hooks/useNavigationHistory";

/**
 * A-090: a paleta de comandos (Ctrl+K) navegava e mostrava um aviso
 * ("Novo Workflow"), mas nada abria — o usuário ainda tinha de achar o botão
 * na tela. Este canal leva, junto com a navegação, a ação que a tela de
 * destino deve executar assim que montar.
 *
 * Dois caminhos, porque os dois acontecem:
 * - a tela ainda não está montada (a paleta acabou de navegar) → a ação fica
 *   guardada aqui e o `useAcaoDeAtalho` a consome na montagem;
 * - a tela já está montada (o usuário já estava nela) → o evento avisa.
 *
 * A ação é consumida uma única vez: quem atende limpa o pedido, para não
 * reabrir o formulário a cada remontagem.
 */
export interface AcaoDeAtalho {
  view: View;
  acao: string;
  dados?: Record<string, unknown>;
}

const EVENTO = "lux:acao-de-atalho";

let pendente: AcaoDeAtalho | null = null;

/** Registra o pedido e avisa quem já estiver montado. */
export function pedirAcaoDeAtalho(pedido: AcaoDeAtalho) {
  pendente = pedido;
  window.dispatchEvent(
    new CustomEvent<AcaoDeAtalho>(EVENTO, { detail: pedido }),
  );
}

/** Só para teste: o pedido que ainda não foi atendido. */
export function acaoDeAtalhoPendente(): AcaoDeAtalho | null {
  return pendente;
}

/** Só para teste: descarta o pedido guardado. */
export function limparAcaoDeAtalho() {
  pendente = null;
}

/**
 * Executa `executar` quando chegar o pedido `acao` para esta `view`.
 * O callback não precisa ser estável: a referência é guardada em `ref`.
 */
export function useAcaoDeAtalho(
  view: View,
  acao: string,
  executar: (dados?: Record<string, unknown>) => void,
) {
  const ref = useRef(executar);
  useEffect(() => {
    ref.current = executar;
  });

  useEffect(() => {
    const atende = (pedido: AcaoDeAtalho | null | undefined) => {
      if (!pedido || pedido.view !== view || pedido.acao !== acao) return;
      pendente = null;
      ref.current(pedido.dados);
    };

    atende(pendente);
    const ouvinte = (e: Event) =>
      atende((e as CustomEvent<AcaoDeAtalho>).detail);
    window.addEventListener(EVENTO, ouvinte);
    return () => window.removeEventListener(EVENTO, ouvinte);
  }, [view, acao]);
}
