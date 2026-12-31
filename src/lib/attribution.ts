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

/**
 * E104 (G02-F5): canal de um toque. Até aqui só a campanha de e-mail contava
 * como toque; reunião, ligação, LinkedIn e mensagem ficavam de fora e a receita
 * deles caía em "sem atribuição".
 */
export type CanalDeToque = "campanha" | "ligacao" | "reuniao" | "linkedin" | "mensagem";

export const ROTULO_DO_CANAL: Record<CanalDeToque, string> = {
  campanha: "Campanha",
  ligacao: "Ligação",
  reuniao: "Reunião",
  linkedin: "LinkedIn",
  mensagem: "Mensagem",
};

export type Toque = {
  companyId: string;
  /** Id da origem do toque (campanha, atividade ou mensagem). */
  origemId: string;
  /** Nome da origem; quando ausente cai no rótulo do canal. */
  nome: string;
  em: string;
  canal: CanalDeToque;
};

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

export type CanalAtribuido = {
  canal: CanalDeToque;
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
  /** E104: quadro por canal, além do quadro por campanha. */
  canais?: CanalAtribuido[];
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
/**
 * E104 (G02-F5): atribuição por **canal**. Recebe toques de qualquer origem
 * (campanha, ligação, reunião, LinkedIn, mensagem) e devolve, para o modelo
 * escolhido, quanto de receita cada canal levou.
 *
 * Regra preservada de `calcularAtribuicao`: toque posterior ao fechamento não
 * conta; negócio sem nenhum toque anterior continua em "sem atribuição".
 */
export function calcularAtribuicaoPorCanal(
  toques: Toque[],
  negocios: NegocioFechado[],
  modelo: ModeloAtribuicao = "ultimo",
): Atribuicao {
  const porEmpresa = new Map<string, Toque[]>();
  const totalDeToques = new Map<CanalDeToque, number>();

  for (const t of toques) {
    if (!t?.companyId || !t.canal) continue;
    if (emMilissegundos(t.em) === null) continue;
    const lista = porEmpresa.get(t.companyId);
    if (lista) lista.push(t);
    else porEmpresa.set(t.companyId, [t]);
    totalDeToques.set(t.canal, (totalDeToques.get(t.canal) ?? 0) + 1);
  }

  const acumulado = new Map<CanalDeToque, { receita: number; negocios: Set<string> }>();
  let receitaTotal = 0;
  let receitaSemAtribuicao = 0;
  let negociosSemAtribuicao = 0;

  for (const n of negocios) {
    const valor = Number(n.valor);
    if (!Number.isFinite(valor) || valor <= 0) continue;
    const fechou = emMilissegundos(n.fechadoEm);
    if (fechou === null) continue;
    receitaTotal += valor;

    // Um canal conta uma única vez por negócio: o primeiro ou o último toque
    // daquele canal antes do fechamento.
    const porCanal = new Map<CanalDeToque, number>();
    for (const t of porEmpresa.get(n.companyId) ?? []) {
      const quando = emMilissegundos(t.em);
      if (quando === null || quando > fechou) continue;
      const atual = porCanal.get(t.canal);
      if (atual === undefined) porCanal.set(t.canal, quando);
      else if (modelo === "primeiro" ? quando < atual : quando > atual) porCanal.set(t.canal, quando);
    }

    if (porCanal.size === 0) {
      receitaSemAtribuicao += valor;
      negociosSemAtribuicao += 1;
      continue;
    }

    let escolhidos: CanalDeToque[];
    if (modelo === "linear") {
      escolhidos = [...porCanal.keys()];
    } else {
      const ordenado = [...porCanal.entries()].sort((a, b) => a[1] - b[1]);
      const escolhido = modelo === "primeiro" ? ordenado[0] : ordenado[ordenado.length - 1];
      escolhidos = [escolhido[0]];
    }

    const parte = valor / escolhidos.length;
    for (const canal of escolhidos) {
      const atual = acumulado.get(canal);
      if (atual) {
        atual.receita += parte;
        atual.negocios.add(n.id);
      } else {
        acumulado.set(canal, { receita: parte, negocios: new Set([n.id]) });
      }
    }
  }

  const receitaAtribuida = receitaTotal - receitaSemAtribuicao;
  const canais: CanalAtribuido[] = [...acumulado.entries()]
    .map(([canal, dados]) => ({
      canal,
      negocios: dados.negocios.size,
      toques: totalDeToques.get(canal) ?? 0,
      receita: dados.receita,
      participacao: receitaAtribuida > 0 ? (dados.receita / receitaAtribuida) * 100 : 0,
    }))
    .sort((a, b) => b.receita - a.receita);

  return {
    modelo,
    campanhas: [],
    canais,
    receitaTotal,
    receitaAtribuida,
    receitaSemAtribuicao,
    negociosSemAtribuicao,
  };
}

/** E104: mapeia o `type` de `deal_activities` para o canal do toque. */
export const canalDaAtividade = (tipo: string): CanalDeToque | null => {
  switch (tipo) {
    case "call":
      return "ligacao";
    case "meeting":
      return "reuniao";
    case "linkedin":
      return "linkedin";
    case "email":
      return "campanha";
    default:
      return null;
  }
};

/** E104: mapeia o `channel` de `message_logs` para o canal do toque. */
export const canalDaMensagem = (canal: string | null): CanalDeToque | null => {
  if (!canal) return null;
  const c = canal.toLowerCase();
  if (["whatsapp", "sms", "telegram", "waba"].includes(c)) return "mensagem";
  if (["email", "e-mail", "mail"].includes(c)) return "campanha";
  return null;
};

/**
 * Chave para casar o mesmo telefone escrito de formas diferentes: DDD + 8
 * dígitos finais. Ignora +55, zero à esquerda e o nono dígito, que o WhatsApp
 * às vezes omite. Sem DDD devolve `null`: casar só pelo final trocaria empresa.
 */
export const chaveDeTelefone = (telefone: string | null): string | null => {
  let d = (telefone ?? "").replace(/\D/g, "").replace(/^0+/, "");
  if (d.startsWith("55") && (d.length === 12 || d.length === 13)) d = d.slice(2);
  if (d.length === 11 && d[2] === "9") d = d.slice(0, 2) + d.slice(3);
  return d.length >= 10 ? d : null;
};

/**
 * E104: `message_logs` guarda só o número de destino, então a empresa é achada
 * pelo telefone dela ou de um contato dela. Número repetido em duas empresas
 * não diz de quem foi a venda e fica de fora.
 */
export function toquesDeMensagem(
  mensagens: { id: string; channel: string | null; to_number: string | null; sent_at: string | null }[],
  telefones: { companyId: string | null; telefone: string | null }[],
): Toque[] {
  const empresaDoTelefone = new Map<string, string | null>();
  for (const { companyId, telefone } of telefones) {
    const chave = chaveDeTelefone(telefone);
    if (!chave || !companyId) continue;
    const atual = empresaDoTelefone.get(chave);
    empresaDoTelefone.set(chave, atual === undefined || atual === companyId ? companyId : null);
  }
  const toques: Toque[] = [];
  for (const m of mensagens) {
    const canal = canalDaMensagem(m.channel);
    const chave = chaveDeTelefone(m.to_number);
    const companyId = chave ? empresaDoTelefone.get(chave) : null;
    if (!canal || !companyId || !m.sent_at) continue;
    toques.push({ companyId, origemId: m.id, nome: ROTULO_DO_CANAL[canal], em: m.sent_at, canal });
  }
  return toques;
}
