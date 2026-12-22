import { useCallback } from "react";
import { useConfirm } from "@/hooks/confirm-context";

interface PedidoDeConfirmacao {
  /** Pergunta curta, com o objeto da ação: "Excluir este webhook?". */
  titulo: string;
  /** O que acontece, em uma frase, incluindo o que não volta. */
  descricao: string;
  /** Texto do botão que confirma. Padrão: "Excluir". */
  rotulo?: string;
}

/**
 * A-094 — ações destrutivas aconteciam num clique só.
 *
 * Revogar chave de API, excluir webhook, campanha, sinal, resultado de raspagem,
 * configuração de IPC, regra de IP, aparelho ou sessão disparavam a mutação
 * direto no `onClick`, sem pergunta e sem desfazer. Este atalho envolve o
 * `<ConfirmProvider>` (já montado em `App.tsx`) para que cada chamada vire uma
 * linha só no componente.
 *
 * A ação só roda se a pessoa confirmar; recusa não é erro.
 */
export function useConfirmarAcao() {
  const confirmar = useConfirm();

  return useCallback(
    async (pedido: PedidoDeConfirmacao, acao: () => void | Promise<unknown>) => {
      const ok = await confirmar({
        title: pedido.titulo,
        description: pedido.descricao,
        confirmLabel: pedido.rotulo ?? "Excluir",
        variant: "destructive",
      });
      if (!ok) return false;
      await acao();
      return true;
    },
    [confirmar],
  );
}
