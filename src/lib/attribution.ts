/**
 * Atribuicao multi-toque: distribui a receita dos negocios ganhos entre as
 * campanhas que tocaram a empresa antes do fechamento.
 *
 * Um "toque" e uma linha de `campaign_recipients` (uma campanha alcancou uma
 * empresa). Negocios cuja empresa nunca foi tocada ficam em
 * `receitaSemAtribuicao` - sem isso o relatorio inflaria a receita das
 * campanhas com negocios que vieram de outro canal.
 */
export type ModeloAtribuicao = "primeiro" | "ultimo" | "linear";

export type ToqueDeCampanha = {
  companyId: string;
  campaignId: string;
  campanha: string;
  /** ISO do toque mais representativo (ou o `sent_at` quando nao houve interacao). */
  em: string;
};

export type NegocioFechado = {
  id: string;
  companyId: string;
  valor: number;
  fechadoEm: string;
};

export type CampanhaAtribuida = {
  campaignId: string;
  campanha: string;
  negocios: number;
  toques: number;
  receita: number;
  participacao: number;
};

export type Atribuicao = {
  modelo: ModeloAtribuicao;
  campanhas: CampanhaAtribuida[];
  receitaTotal: number;
  receitaAtribuida: number;
  receitaSemAtribuicao: number;
  negociosSemAtribuicao: number;
};

function emMilissegundos(iso: string): number | null {
  if (!iso) return null;
  const t = Date.parse(iso);
  return Number.isFinite(t) ? t : null;
}

export function calcularAtribuicao(
  toques: ToqueDeCampanha[],
  negocios: NegocioFechado[],
  modelo: ModeloAtribuicao = "ultimo",
): Atribuicao {
  const toquesPorEmpresa = new Map<string, ToqueDeCampanha[]>();
  const totalDeToques = new Map<string, number>();
  const nomeDaCampanha = new Map<string, string>();

  for (const t of toques) {
    if (!t.companyId || !t.campaignId) continue;
    if (emMilissegundos(t.em) === null) continue;
    const lista = toquesPorEmpresa.get(t.companyId);
    if (lista) lista.push(t);
    else toquesPorEmpresa.set(t.companyId, [t]);
    totalDeToques.set(t.campaignId, (totalDeToques.get(t.campaignId) ?? 0) + 1);
    if (t.campanha) nomeDaCampanha.set(t.campaignId, t.campanha);
  }

  const acumulado = new Map<string, { receita: number; negocios: Set<string> }>();
  let receitaTotal = 0;
  let receitaSemAtribuicao = 0;
  let negociosSemAtribuicao = 0;

  for (const n of negocios) {
    const valor = Number(n.valor);
    if (!Number.isFinite(valor) || valor <= 0) continue;
    const fechou = emMilissegundos(n.fechadoEm);
    if (fechou === null) continue;
    receitaTotal += valor;

    const candidatos = (toquesPorEmpresa.get(n.companyId) ?? []).filter((t) => {
      const quando = emMilissegundos(t.em);
      return quando !== null && quando <= fechou;
    });
    // Uma campanha pode tocar a mesma empresa varias vezes: o modelo enxerga a
    // campanha uma unica vez por negocio.
    const porCampanha = new Map<string, number>();
    for (const t of candidatos) {
      const quando = emMilissegundos(t.em) as number;
      const atual = porCampanha.get(t.campaignId);
      if (atual === undefined) porCampanha.set(t.campaignId, quando);
      else if (modelo === "primeiro" ? quando < atual : quando > atual) porCampanha.set(t.campaignId, quando);
      if (t.campanha && !nomeDaCampanha.has(t.campaignId)) nomeDaCampanha.set(t.campaignId, t.campanha);
    }

    if (porCampanha.size === 0) {
      receitaSemAtribuicao += valor;
      negociosSemAtribuicao += 1;
      continue;
    }

    let escolhidas: string[];
    if (modelo === "linear") {
      escolhidas = [...porCampanha.keys()];
    } else {
      const ordenado = [...porCampanha.entries()].sort((a, b) => a[1] - b[1]);
      const escolhida = modelo === "primeiro" ? ordenado[0] : ordenado[ordenado.length - 1];
      escolhidas = [escolhida[0]];
    }

    const parte = valor / escolhidas.length;
    for (const campaignId of escolhidas) {
      const atual = acumulado.get(campaignId);
      if (atual) {
        atual.receita += parte;
        atual.negocios.add(n.id);
      } else {
        acumulado.set(campaignId, { receita: parte, negocios: new Set([n.id]) });
      }
    }
  }

  const receitaAtribuida = receitaTotal - receitaSemAtribuicao;
  const campanhas: CampanhaAtribuida[] = [...acumulado.entries()]
    .map(([campaignId, dados]) => ({
      campaignId,
      campanha: nomeDaCampanha.get(campaignId) ?? "Campanha removida",
      negocios: dados.negocios.size,
      toques: totalDeToques.get(campaignId) ?? 0,
      receita: dados.receita,
      participacao: receitaAtribuida > 0 ? (dados.receita / receitaAtribuida) * 100 : 0,
    }))
    .sort((a, b) => b.receita - a.receita);

  return {
    modelo,
    campanhas,
    receitaTotal,
    receitaAtribuida,
    receitaSemAtribuicao,
    negociosSemAtribuicao,
  };
}