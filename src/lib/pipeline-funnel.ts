/**
 * Funil por etapa do pipeline (gap F3 do `02-gaps-enterprise.md`).
 *
 * O funil de conversão de campanhas é fixo (Prospects → Enviados → Abertos →
 * Respondidos → Reuniões). Este aqui é outro: sai de `deal_stages` + `deals`, ou
 * seja, respeita as etapas que a organização configurou.
 *
 * Etapas repetidas na mesma posição (nome igual) são agrupadas: existem orgs com
 * a mesma etapa cadastrada duas vezes, e somar cada id separado mostraria duas
 * barras com o mesmo nome e metade dos negócios em cada uma.
 */

export interface EtapaParaFunil {
  id: string;
  name: string;
  position: number;
  color?: string | null;
  type?: string | null;
  probability?: number | null;
}

export interface NegocioParaFunil {
  stage_id: string | null;
  value: number | null;
}

export interface EstagioDoFunil {
  id: string;
  nome: string;
  posicao: number;
  cor: string;
  tipo: string;
  probabilidade: number;
  negocios: number;
  valor: number;
  pct: number;
}

const SEM_ETAPA = "sem-etapa";
const COR_PADRAO = "hsl(var(--muted-foreground))";

const chaveDoGrupo = (e: EtapaParaFunil) =>
  `${e.position}::${e.name.trim().toLowerCase()}`;

export function montarFunilDeEstagios(
  etapas: EtapaParaFunil[],
  negocios: NegocioParaFunil[],
): EstagioDoFunil[] {
  const grupos = new Map<
    string,
    { nome: string; posicao: number; cor: string; tipo: string; probabilidade: number; ids: Set<string> }
  >();

  for (const e of etapas) {
    const chave = chaveDoGrupo(e);
    const atual = grupos.get(chave);
    if (atual) {
      atual.ids.add(e.id);
      continue;
    }
    grupos.set(chave, {
      nome: e.name.trim(),
      posicao: e.position,
      cor: e.color ?? COR_PADRAO,
      tipo: e.type ?? "open",
      probabilidade: e.probability ?? 0,
      ids: new Set([e.id]),
    });
  }

  const total = negocios.length;
  const linhas: EstagioDoFunil[] = [];
  let semEtapaNegocios = 0;
  let semEtapaValor = 0;
  const contados = new Set<number>();

  for (const [chave, g] of grupos) {
    let qtd = 0;
    let valor = 0;
    negocios.forEach((n, i) => {
      if (!n.stage_id || !g.ids.has(n.stage_id)) return;
      contados.add(i);
      qtd += 1;
      valor += Number(n.value ?? 0);
    });
    linhas.push({
      id: chave,
      nome: g.nome,
      posicao: g.posicao,
      cor: g.cor,
      tipo: g.tipo,
      probabilidade: g.probabilidade,
      negocios: qtd,
      valor,
      pct: total > 0 ? Math.round((qtd / total) * 100) : 0,
    });
  }

  negocios.forEach((n, i) => {
    if (contados.has(i)) return;
    semEtapaNegocios += 1;
    semEtapaValor += Number(n.value ?? 0);
  });

  linhas.sort((a, b) => a.posicao - b.posicao || a.nome.localeCompare(b.nome));

  if (semEtapaNegocios > 0) {
    linhas.push({
      id: SEM_ETAPA,
      nome: "Sem etapa",
      posicao: Number.MAX_SAFE_INTEGER,
      cor: COR_PADRAO,
      tipo: "open",
      probabilidade: 0,
      negocios: semEtapaNegocios,
      valor: semEtapaValor,
      pct: total > 0 ? Math.round((semEtapaNegocios / total) * 100) : 0,
    });
  }

  return linhas;
}

/** Soma de negócios e valor de todas as etapas — cabeçalho do card. */
export const totaisDoFunil = (linhas: EstagioDoFunil[]) =>
  linhas.reduce(
    (acc, l) => ({ negocios: acc.negocios + l.negocios, valor: acc.valor + l.valor }),
    { negocios: 0, valor: 0 },
  );
