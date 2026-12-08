import { useIsFetching, useIsMutating } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useResetOnChange } from "@/hooks/useSyncedState";
import { TopProgressBar } from "./TopProgressBar";

/**
 * AutoTopProgressBar
 * Monitora globalmente todas as queries e mutações do TanStack Query
 * e exibe o TopProgressBar automaticamente.
 */
export function AutoTopProgressBar() {
  const isFetching = useIsFetching();
  const isMutating = useIsMutating();
  const [active, setActive] = useState(false);

  const emAtividade = isFetching > 0 || isMutating > 0;

  // Liga no mesmo render em que a rede fica pendente...
  if (emAtividade && !active) setActive(true);

  // ...e so desliga apos um pequeno delay, para nao piscar em respostas rapidas.
  useEffect(() => {
    if (emAtividade || !active) return;
    const timer = setTimeout(() => setActive(false), 300);
    return () => clearTimeout(timer);
  }, [emAtividade, active]);

  return <TopProgressBar isAnimating={active} />;
}
