/**
 * A-109 / E047 — todo aviso da tela passa por aqui.
 *
 * O `use-toast` já traduzia o erro técnico, mas 57 arquivos chamavam o `sonner`
 * direto e repassavam a mensagem crua do banco ("duplicate key value violates
 * unique constraint ...", "JWT expired"). Quem usa não é dev.
 *
 * Este módulo expõe a MESMA API do `sonner` (`toast.success`, `.error`,
 * `.info`, `.warning`, `.message`, `.dismiss`, `.custom`, `.promise`,
 * `.loading`) para que a troca de import seja uma linha. O único comportamento
 * novo: `toast.error` traduz o texto principal e a `description` antes de
 * exibir.
 *
 * Nunca inventamos uma frase para um erro desconhecido:
 * `traduzirErroTecnico` devolve o texto original quando não reconhece o padrão.
 */
import * as SonnerModulo from "sonner";
import type { ExternalToast } from "sonner";
import { traduzirErroTecnico } from "@/lib/mensagensDeErro";

type Chamavel = (...args: never[]) => unknown;
type SonnerTipo = Chamavel & Record<string, Chamavel>;

/*
 * O `sonner` muda de forma entre versões e entre CJS/ESM: ora exporta `toast`
 * nomeado, ora só em `default` (e no ambiente de teste pode não carregar).
 * Em vez de fixar um dos dois e quebrar no próximo upgrade, procuramos o objeto
 * nos dois lugares e, na falta dele, usamos um no-op — um aviso nunca deve
 * derrubar a tela.
 */
const modulo = SonnerModulo as unknown as {
  toast?: unknown;
  default?: { toast?: unknown };
};
const sonner = (modulo.toast ?? modulo.default?.toast) as
  SonnerTipo | undefined;

const semAviso = (() => undefined) as unknown as SonnerTipo;
const base = (sonner ?? semAviso) as SonnerTipo;
const chamar = (nome: string, ...args: unknown[]) => {
  const fn = base[nome];
  return typeof fn === "function" ? fn(...(args as never[])) : undefined;
};

/** Traduz a mensagem e, se houver, a descrição — sem perder os outros campos. */
function traduzir(
  opcoes?: ExternalToast | string,
): ExternalToast | string | undefined {
  if (opcoes == null) return opcoes;
  if (typeof opcoes === "string") return traduzirErroTecnico(opcoes);
  const traduzidas: ExternalToast = { ...opcoes };
  if (typeof traduzidas.description === "string") {
    traduzidas.description = traduzirErroTecnico(traduzidas.description);
  }
  return traduzidas;
}

/** Mensagem já amigável: não passa pela tradução (evita mexer em texto nosso). */
function direto(mensagem: unknown, opcoes?: ExternalToast) {
  return (
    chamar("call", mensagem, opcoes) ?? chamar("default", mensagem, opcoes)
  );
}

const toast = Object.assign(
  (mensagem: unknown, opcoes?: ExternalToast) =>
    typeof base === "function"
      ? (base as unknown as Chamavel)(mensagem as never, opcoes as never)
      : undefined,
  {
    success: (m: unknown, o?: ExternalToast) => chamar("success", m, o),
    info: (m: unknown, o?: ExternalToast) => chamar("info", m, o),
    warning: (m: unknown, o?: ExternalToast) => chamar("warning", m, o),
    message: (m: unknown, o?: ExternalToast) => chamar("message", m, o),
    custom: (m: unknown, o?: ExternalToast) => chamar("custom", m, o),
    dismiss: (m?: unknown) => chamar("dismiss", m),
    loading: (m: unknown, o?: ExternalToast) => chamar("loading", m, o),
    promise: (p: unknown, dados?: unknown) => chamar("promise", p, dados),
    /**
     * Falha: o texto principal e a descrição saem traduzidos. O relato técnico
     * completo continua indo para o console por `reportarErro`.
     */
    error(mensagem: unknown, opcoes?: ExternalToast) {
      const principal =
        typeof mensagem === "string" ? traduzirErroTecnico(mensagem) : mensagem;
      return chamar("error", principal, traduzir(opcoes));
    },
  },
);

export { toast };
export type { ExternalToast };
