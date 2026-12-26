import { toast as sonnerToast, type ExternalToast } from "sonner";
import { traduzirErroTecnico } from "@/lib/mensagensDeErro";

/**
 * Aviso padrão do sistema (A-109 / E047).
 *
 * A biblioteca `sonner` usada direto mostrava a mensagem crua do erro, em
 * inglês ou com o texto técnico do Postgres. Este wrapper passa título e
 * descrição pelo tradutor — o mesmo que o `use-toast` já fazia — para que o
 * vendedor leia a mensagem em português.
 */
function comTraducao(mensagem: unknown, opcoes?: ExternalToast): [string, ExternalToast?] {
  const traduzida = traduzirErroTecnico(mensagem) || String(mensagem ?? "");
  if (!opcoes) return [traduzida, opcoes];
  const comDescricao = opcoes.description
    ? { ...opcoes, description: traduzirErroTecnico(opcoes.description) }
    : opcoes;
  return [traduzida, comDescricao];
}

type Fn = (...args: unknown[]) => unknown;

function envolver(fn: Fn): Fn {
  return ((mensagem: unknown, opcoes?: ExternalToast) => {
    const [texto, opts] = comTraducao(mensagem, opcoes);
    return fn(texto, opts);
  }) as Fn;
}

export const toast = Object.assign(
  (mensagem: unknown, opcoes?: ExternalToast) => toast.success(mensagem, opcoes),
  {
    success: envolver(sonnerToast.success),
    error: envolver(sonnerToast.error),
    info: envolver(sonnerToast.info),
    warning: envolver(sonnerToast.warning),
    message: envolver(sonnerToast.message),
    loading: envolver(sonnerToast.loading),
    promise: sonnerToast.promise,
    custom: sonnerToast.custom,
    dismiss: sonnerToast.dismiss,
    getHistory: sonnerToast.getHistory,
  },
) as typeof sonnerToast;
