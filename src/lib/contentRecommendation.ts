// Recomendacao de conteudo por negocio (I8 da matriz enterprise).
//
// O gap pedia "content recommendation" do tipo propensao de compra. Sem
// provedor externo, o que da para entregar de verdade e indicar, entre os
// templates e materiais que a organizacao JA tem, qual serve para aquele
// negocio agora — e por que. Nada e inventado: toda recomendacao aponta para
// um template real da org, com pontuacao deterministica e motivo legivel.

export type DealStageKind = "open" | "won" | "lost";

export type ContentCandidate = {
  id: string;
  name: string;
  category: string;
  subject: string | null;
  usage_count: number;
  last_used_at: string | null;
};

export type ContentTarget = {
  stageKind: DealStageKind;
  stageProbability: number;
  value: number;
  priority: string | null;
  tags: string[];
  companySector?: string | null;
};

export type ContentRecommendation = {
  template: ContentCandidate;
  score: number;
  reasons: string[];
};

/** Categoria de template que faz sentido em cada etapa do funil. */
export const CATEGORIAS_POR_ETAPA: Record<string, string[]> = {
  abertura: ["prospeccao", "reativacao"],
  qualificacao: ["prospeccao", "follow-up"],
  proposta: ["proposta", "reuniao"],
  fechamento: ["proposta", "follow-up"],
  ganho: ["geral", "reuniao"],
  perdido: ["reativacao"],
};

/**
 * Classifica a etapa em uma faixa de intencao com base na probabilidade
 * (funil customizavel do F3) e no estado terminal da etapa.
 */
export function faixaDaEtapa(target: Pick<ContentTarget, "stageKind" | "stageProbability">): string {
  if (target.stageKind === "won") return "ganho";
  if (target.stageKind === "lost") return "perdido";
  const p = Number(target.stageProbability) || 0;
  if (p < 25) return "abertura";
  if (p < 55) return "qualificacao";
  if (p < 85) return "proposta";
  return "fechamento";
}

const setorParaCategoria: Record<string, string> = {
  tecnologia: "proposta",
  financeiro: "proposta",
  saude: "reuniao",
  varejo: "follow-up",
  industria: "reuniao",
};

/**
 * Pontua os candidatos para o negocio. Maior pontuacao = mais aderente.
 * Devolve no maximo `limite` itens e descarta o que nao pontuou nada.
 */
export function recomendarConteudo(
  target: ContentTarget,
  candidatos: ContentCandidate[],
  limite = 3,
): ContentRecommendation[] {
  const faixa = faixaDaEtapa(target);
  const preferidas = CATEGORIAS_POR_ETAPA[faixa] ?? [];
  const tags = new Set((target.tags ?? []).map((t) => t.toLowerCase()));
  const setor = (target.companySector ?? "").toLowerCase();

  const avaliados = candidatos.map((template) => {
    let score = 0;
    const reasons: string[] = [];
    const categoria = (template.category ?? "").toLowerCase();

    if (preferidas.includes(categoria)) {
      score += 40;
      reasons.push(`categoria "${categoria}" combina com a etapa ${faixa}`);
    }
    if (setor && setorParaCategoria[setor] === categoria) {
      score += 25;
      reasons.push(`usado no setor ${setor}`);
    }
    if (tags.has(categoria)) {
      score += 15;
      reasons.push(`tag do negocio: ${categoria}`);
    }
    if (target.stageKind === "lost" && categoria === "reativacao") {
      score += 20;
      reasons.push("negocio perdido: reativacao e o caminho");
    }
    if (Number(template.usage_count) > 0) {
      score += Math.min(10, Number(template.usage_count));
      reasons.push(`ja usado ${template.usage_count}x pela equipe`);
    }
    if (template.subject) {
      score += 5;
      reasons.push("tem assunto pronto");
    }
    return { template, score, reasons };
  });

  return avaliados
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score || a.template.name.localeCompare(b.template.name))
    .slice(0, limite);
}

/** Templates de exemplo do modo demonstracao. */
export const DEMO_TEMPLATES: ContentCandidate[] = [
  { id: "t-01", name: "Primeiro contato — apresentacao", category: "prospeccao", subject: "{{empresa}}: ideias rapidas", usage_count: 12, last_used_at: null },
  { id: "t-02", name: "Follow-up da proposta", category: "proposta", subject: "Proposta {{empresa}}", usage_count: 7, last_used_at: null },
  { id: "t-03", name: "Agenda da reuniao tecnica", category: "reuniao", subject: "Antes da nossa reuniao", usage_count: 4, last_used_at: null },
  { id: "t-04", name: "Reativacao 90 dias", category: "reativacao", subject: "Voltou a pensar em nos?", usage_count: 2, last_used_at: null },
  { id: "t-05", name: "Checagem de acompanhamento", category: "follow-up", subject: "Alguma duvida?", usage_count: 9, last_used_at: null },
];
