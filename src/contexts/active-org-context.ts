import { createContext, useContext } from "react";
import type { OrgMembership } from "@/hooks/useOrganizations";

export interface ActiveOrgContextValue {
  activeOrgId: string | null;
  activeOrg: OrgMembership | null;
  setActive: (id: string) => void;
  /**
   * `true` enquanto a organizaÃ§Ã£o ativa ainda nÃ£o foi resolvida (lista de
   * vÃ­nculos carregando ou prestes a ser aplicada). Permite avisar o usuÃ¡rio
   * em vez de mostrar telas vazias sem explicaÃ§Ã£o (etapa 258).
   */
  isResolvingOrg: boolean;
}

// Valor-padrão seguro (mesma convenção de auth-context.ts) em vez de lançar
// quando não há <ActiveOrgProvider> — cobre componentes renderizados fora
// da árvore do provider em testes unitários (a maioria só mocka o módulo
// @/hooks/useOrganizations e nunca chega perto do provider real) sem
// precisar caçar cada teste um a um. Produção sempre tem o provider (ver
// App.tsx), então isto só é observável em testes/uso indevido.
const DEFAULT_VALUE: ActiveOrgContextValue = {
  activeOrgId: null,
  activeOrg: null,
  setActive: () => {},
  isResolvingOrg: false,
};

export const ActiveOrgContext = createContext<ActiveOrgContextValue>(DEFAULT_VALUE);

/** Lê a organização ativa do Context — mesma API de antes, agora compartilhada. */
export function useActiveOrganization(): ActiveOrgContextValue {
  return useContext(ActiveOrgContext);
}
