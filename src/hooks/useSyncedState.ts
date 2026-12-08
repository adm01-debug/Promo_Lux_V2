import { type Dispatch, type SetStateAction, useCallback, useEffect, useState } from "react";

/**
 * Estado local que se reinicia quando o valor de origem chega (ou troca de
 * identidade). Formularios de configuracao precisam disso: o usuario edita uma
 * copia, e a copia e refeita quando o dado do servidor muda.
 *
 * A comparacao usa a identidade do objeto porque as queries do React Query
 * criam um objeto novo so quando a resposta muda de fato; comparar por valor
 * exigiria serializar a cada render do componente.
 *
 * Diferente de `useEffect(() => setX(origem), [origem])`, nao renderiza duas
 * vezes: o estado e o de origem ja no primeiro render em que ela existe.
 */
export function useSyncedState<T>(
  origem: T | null | undefined,
): [T | undefined, Dispatch<SetStateAction<T | undefined>>] {
  const [valor, setValor] = useState<T | undefined>(undefined);
  const [anterior, setAnterior] = useState<T | null | undefined>(undefined);

  if (origem !== anterior) {
    setAnterior(origem);
    if (origem != null) setValor(origem);
  }

  return [valor, setValor];
}

/**
 * Valor que volta para `inicial` sempre que `chave` muda.
 *
 * Usa `setState` durante o render - o padrao que o React recomenda para ajustar
 * estado quando a origem muda - entao o reset chega antes do commit, sem o
 * render extra que um `useEffect` de reset causaria.
 */
export function useResetOnChange<T>(
  chave: string,
  inicial: T | (() => T),
): [T, Dispatch<SetStateAction<T>>] {
  const resolver = () =>
    typeof inicial === "function" ? (inicial as () => T)() : inicial;
  const [guardado, setGuardado] = useState<{ chave: string; valor: T }>(() => ({
    chave,
    valor: resolver(),
  }));

  if (guardado.chave !== chave) {
    setGuardado({ chave, valor: resolver() });
  }

  const valor = guardado.chave === chave ? guardado.valor : resolver();

  // Estavel enquanto a chave nao muda: pode entrar em dependencias de efeito
  // sem rearmar o efeito a cada render.
  const setValor = useCallback<Dispatch<SetStateAction<T>>>(
    (proximo) =>
      setGuardado((atual) => ({
        chave,
        valor:
          typeof proximo === "function"
            ? (proximo as (anterior: T) => T)(atual.valor)
            : proximo,
      })),
    [chave],
  );

  return [valor, setValor];
}

/**
 * Relogio que avanca sozinho. Os paineis comparam datas com "agora"; ler
 * `Date.now()` no render e impuro, entao o valor vem de estado atualizado por
 * um timer. Tambem faz o filtro de periodo acompanhar o tempo de verdade.
 */
export function useNow(intervaloMs = 60_000): number {
  const [agora, setAgora] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setAgora(Date.now()), intervaloMs);
    return () => clearInterval(id);
  }, [intervaloMs]);

  return agora;
}
