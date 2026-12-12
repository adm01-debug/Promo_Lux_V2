/**
 * Rotas de página própria que existem em modo demonstração mas não têm dados de
 * exemplo — `src/lib/demoViews.ts` só cobre as views de dentro de `/`.
 *
 * A decisão de manter essas rotas abertas na demonstração está em
 * `docs/qa/DECISAO-092-modo-demonstracao.md`; o que faltava era o aviso (ver
 * `DemoRouteBanner`).
 */
export const DEMO_ROUTES_SEM_DADOS: readonly string[] = [
  "/monitoring",
  "/settings/cnpj",
  "/admin/companies",
];

/** A rota atual é uma das que precisam do aviso de demonstração? */
export const precisaDeAvisoDemo = (pathname: string, isDemoMode: boolean): boolean =>
  isDemoMode && DEMO_ROUTES_SEM_DADOS.includes(pathname.replace(/\/+$/, "") || "/");
