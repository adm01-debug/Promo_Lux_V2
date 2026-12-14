/**
 * Regras de ordenação do layout do dashboard (gap F1 do
 * `02-gaps-enterprise.md`).
 *
 * Widget oculto continua na ordem salva: quando volta, reaparece no lugar que
 * ele ocupava em relação aos outros ocultos, e o arraste só reordena o que está
 * visível. Manter isso fora do componente deixa a regra testável.
 */

/** Largura do widget na grade do dashboard: linha inteira ou meia. */
export type DashboardLargura = "full" | "half";

export const LARGURA_PADRAO: DashboardLargura = "full";

/** Valor vindo do banco (jsonb) pode ser qualquer coisa: só `half` estreita. */
export const normalizarLargura = (valor: unknown): DashboardLargura =>
  valor === "half" ? "half" : LARGURA_PADRAO;

export const visiveis = <T extends string>(order: T[], ocultos: T[]): T[] =>
  order.filter((id) => !ocultos.includes(id));

export const ocultosDaOrdem = <T extends string>(order: T[], ocultos: T[]): T[] =>
  order.filter((id) => ocultos.includes(id));

/** Move o widget visível de `from` para `to`, devolvendo a ordem completa. */
export function reordenarVisiveis<T extends string>(
  order: T[],
  ocultos: T[],
  from: number,
  to: number,
): T[] {
  const lista = visiveis(order, ocultos);
  if (from < 0 || from >= lista.length || to < 0 || to >= lista.length || from === to) {
    return order;
  }
  const [moved] = lista.splice(from, 1);
  lista.splice(to, 0, moved);
  return [...lista, ...ocultosDaOrdem(order, ocultos)];
}

/**
 * Classe de grid da grade de 2 colunas (`lg`). Widget de largura cheia ocupa as
 * duas colunas, então o layout padrão continua visualmente idêntico ao antigo
 * empilhamento em largura total.
 */
export const classeDeLargura = (largura: DashboardLargura): string =>
  largura === "half" ? "lg:col-span-1" : "lg:col-span-2";
