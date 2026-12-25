/**
 * A-109 / E047 — todo aviso da tela passa por aqui.
 *
 * O `use-toast` j? traduzia o erro técnico, mas 57 arquivos chamam o `sonner`
 * direto e repassavam a mensagem crua do banco ("duplicate key value violates
 * unique constraint ...", "JWT expired"). Quem usa n?o é dev.
 *
 * Este módulo expõe a MESMA API do `sonner` (`toast.success`, `.error`,
 * `.info`, `.warning`, `.message`, `.dismiss`, `.custom`, `.promise`, `.loading`)
 * para que a troca de import seja uma linha. O único comportamento novo:
 * `toast.error` traduz o texto principal e a `description` antes de exibir.
 *
 * Nunca inventamos uma frase para um erro desconhecido: `traduzirErroTecnico`
 * devolve o texto original quando n?o reconhece o padr?o.
 */
import { toast as sonner, type ExternalToast } from "@/lib/aviso";
import { traduzirErroTecnico } from "@/lib/mensagensDeErro";

/** Traduz a mensagem e, se houver, a descrição — sem perder os outros campos. */
function traduzir(opcoes?: ExternalToast | string): ExternalToast | string | undefined {
  if (opcoes == null) return opcoes;
  if (typeof opcoes === "string") return traduzirErroTecnico(opcoes);
  const traduzidas: ExternalToast = { ...opcoes };
  if (typeof traduzidas.description === "string") {
    traduzidas.description = traduzirErroTecnico(traduzidas.description);
  }
  return traduzidas;
}

/** Mensagem j? amigável: n?o passa pela tradução (evita mexer em texto nosso). */
function direto(mensagem: unknown, opcoes?: ExternalToast) {
  return sonner(mensagem as never, opcoes);
}

const toast = Object.assign(direto, {
  /** Avisos de sucesso/informação j? são nossos: passam intactos. */
  success: sonner.success,
  info: sonner.info,
  warning: sonner.warning,
  message: sonner.message,
  custom: sonner.custom,
  dismiss: sonner.dismiss,
  loading: sonner.loading,
  promise: sonner.promise,
  /**
   * Falha: o texto principal e a descrição saem traduzidos. O relato técnico
   * completo continua indo para o console por `reportarErro`.
   */
  error(mensagem: unknown, opcoes?: ExternalToast) {
    const principal =
      typeof mensagem === "string" ? traduzirErroTecnico(mensagem) : mensagem;
    return sonner.error(principal as never, traduzir(opcoes) as ExternalToast);
  },
});

export { toast };
export type { ExternalToast };
