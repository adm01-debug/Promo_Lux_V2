import { createContext, useContext } from "react";
import type { OrgMembership } from "@/hooks/useOrganizations";

export interface ActiveOrgContextValue {
  activeOrgId: string | null;
  activeOrg: OrgMembership | null;
  setActive: (id: string) => void;
  /**
   * `true` enquanto a organização ativa ainda não foi resolvida (lista de
   * vínculos carregando ou prestes a ser aplicada). Permite avisar o usuário
   * em vez de mostrar telas vazias sem explicação (etapa 258).
   */
  isResolvingOrg: boolean;
  /**
   * SaÃºde do canal Realtime (WebSocket) da organizaÃ§Ã£o ativa. `navigator.onLine`
   * sÃ³ diz se existe rede local; aqui o sinal vem do prÃ³prio canal â€” se ele cai
   * (`CHANNEL_ERROR`/`TIMED_OUT`/`CLOSED`) o app para de receber empresas e
   * jobs novos em tempo real mesmo com internet boa (etapa F29).
   */
  realtimeStatus: RealtimeStatus;
}

export type RealtimeStatus = "conectado" | "conectando" | "desconectado";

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
  realtimeStatus: "conectando",
};

export const ActiveOrgContext = createContext<ActiveOrgContextValue>(DEFAULT_VALUE);

/** Lê a organização ativa do Context — mesma API de antes, agora compartilhada. */
export function useActiveOrganization(): ActiveOrgContextValue {
  return useContext(ActiveOrgContext);
}
