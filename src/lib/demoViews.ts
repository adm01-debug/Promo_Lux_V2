import type { View } from "@/hooks/useNavigationHistory";

/**
 * Views que não têm dados de exemplo. Na demonstração elas mostram um aviso
 * explicativo em vez de uma tela vazia (ver `DemoNotice`).
 *
 * As views com demonstração são: dashboard, workflows, companies, intent,
 * campaigns, stakeholders e deals — mais `settings`, que abre na aba da conta
 * (leitura da própria sessão). Toda view nova entra nesta lista até receber
 * dados de exemplo próprios.
 *
 * Etapa 092 (G4-2): esta lista cobre as views de dentro de `/`. As páginas com
 * rota própria (`/monitoring`, `/settings/cnpj`, `/admin/companies`) não são
 * `View`: cada uma trata a demonstração por conta própria, retornando
 * `DemoNotice` quando `isDemoMode` é verdadeiro. A demonstração continua
 * liberando essas rotas de propósito — a decisão e o motivo estão em
 * `docs/qa/DECISAO-092-modo-demonstracao.md`; não "conserte" o guarda de rota
 * de `src/App.tsx:132-142` sem ler de lá.
 */
export const DEMO_UNSUPPORTED_VIEWS: readonly View[] = [
  "icp",
  "ai-agent",
  "analytics",
  "gmaps",
  "scrape-results",
  "map",
  "organizations",
  "integrations",
  "org-violations",
  "rls-discovery",
  "monitoring",
  "automations",
  "recycle-bin",
  "suppressions",
  "lusha",
  "espelho",
];

/** A view deve trocar o conteúdo pelo aviso de demonstração? */
export const shouldShowDemoNotice = (view: View, isDemoMode: boolean): boolean =>
  isDemoMode && DEMO_UNSUPPORTED_VIEWS.includes(view);