// O ConfirmProvider real abre um di?logo e espera clique: em teste, usar o
// provider real trava qualquer bot?o que pe?a confirma??o. Este provider
// responde "sim" na hora, para que o teste foque no efeito da a??o.
import type { ReactNode } from "react";
import { ConfirmContext } from "@/hooks/confirm-context";

export function ConfirmarAceitando({ children }: { children: ReactNode }) {
  return (
    <ConfirmContext.Provider value={() => Promise.resolve(true)}>
      {children}
    </ConfirmContext.Provider>
  );
}

export function ConfirmarRecusando({ children }: { children: ReactNode }) {
  return (
    <ConfirmContext.Provider value={() => Promise.resolve(false)}>
      {children}
    </ConfirmContext.Provider>
  );
}
