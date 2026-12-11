// Timeline unificada da empresa (B3 do `docs/auditoria-planejado/02-gaps-enterprise.md`).
//
// Antes a aba "Timeline" do modal só mostrava a criação da empresa, o
// enriquecimento e os sinais de intenção — negócios, atividades do CRM,
// tarefas e o que aconteceu nas campanhas (enviado/aberto/clicado/respondido)
// não apareciam, embora tudo já estivesse gravado no banco. Este módulo junta
// as fontes numa lista única, da mais recente para a mais antiga. Também traz o
// histórico de score, as respostas de satisfação (NPS) e a mudança de estágio de
// ciclo de vida — fontes que já existiam no banco e ficavam fora da timeline.

export interface CompanyTimelineEntry {
  id: string;
  action: string;
  type: string;
  date: string;
  detail: string;
}

export interface FonteTimeline {
  sinais: { id: string; signal: string | null; details: string | null; type: string | null; created_at: string }[];
  negocios: { id: string; title: string | null; created_at: string; closed_at?: string | null; valor?: number | null; moeda?: string | null }[];
  atividades: { id: string; title: string | null; content: string | null; type: string | null; created_at: string }[];
  tarefas: { id: string; title: string; description: string | null; due_at: string | null; completed: boolean; created_at: string }[];
  eventos: { id: string; event_type: string; occurred_at: string; url: string | null; campanha?: string | null; etapa?: string | null }[];
  scores: { id: string; score_anterior: number | null; score_novo: number | null; origem: string | null; created_at: string }[];
  nps: { id: string; score: number | null; comment: string | null; responded_at: string | null }[];
  ciclo: { estagio: string | null; em: string | null };
  criadaEm: string | null;
  enriquecida: boolean;
  contatos: number;
}

/** Rótulo e família visual de cada evento de campanha (`campaign_events.event_type`). */
export const EVENTO_CAMPANHA: Record<string, { acao: string; tipo: string }> = {
  sent: { acao: "E-mail enviado", tipo: "outreach" },
  delivered: { acao: "E-mail entregue", tipo: "outreach" },
  open: { acao: "E-mail aberto", tipo: "engagement" },
  click: { acao: "Link clicado", tipo: "engagement" },
  reply: { acao: "Resposta recebida", tipo: "engagement" },
  bounce: { acao: "E-mail devolvido", tipo: "outreach" },
  unsubscribe: { acao: "Descadastro solicitado", tipo: "outreach" },
};

const fmtData = (iso: string) =>
  new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" });

const corta = (texto: string | null | undefined, limite = 90): string => {
  if (!texto) return "";
  const limpo = texto.replace(/\s+/g, " ").trim();
  return limpo.length > limite ? `${limpo.slice(0, limite - 1)}…` : limpo;
};

/**
 * Junta as fontes numa timeline única, cortada em `limite` eventos. Datas
 * inválidas (registro antigo sem timestamp) caem para o fim em vez de quebrar
 * a ordenação.
 */
export const montarTimeline = (f: FonteTimeline, limite = 60): CompanyTimelineEntry[] => {
  const itens: { entry: CompanyTimelineEntry; ts: number }[] = [];
  const push = (iso: string | null | undefined, entry: Omit<CompanyTimelineEntry, "date">) => {
    const ts = iso ? Date.parse(iso) : NaN;
    itens.push({ entry: { ...entry, date: iso && !isNaN(ts) ? fmtData(iso) : "—" }, ts: isNaN(ts) ? -Infinity : ts });
  };

  for (const s of f.sinais) {
    push(s.created_at, {
      id: `signal-${s.id}`,
      action: s.signal ?? "Sinal de intenção",
      type: "signal",
      detail: s.details ?? s.type ?? "",
    });
  }

  for (const e of f.eventos) {
    const meta = EVENTO_CAMPANHA[e.event_type];
    const acao = meta?.acao ?? `Evento de campanha: ${e.event_type}`;
    push(e.occurred_at, {
      id: `event-${e.id}`,
      action: acao,
      type: meta?.tipo ?? "outreach",
      detail: [e.campanha, e.etapa, e.url ? corta(e.url) : null].filter(Boolean).join(" ? ") || "Campanha de e-mail",
    });
  }

  for (const n of f.negocios) {
    push(n.created_at, {
      id: `deal-${n.id}`,
      action: `Negócio aberto${n.title ? `: ${n.title}` : ""}`,
      type: "qualification",
      detail: "Registrado no CRM",
    });
  }

  // Negocio fechado: so entra quando o negocio foi ganho ou perdido de fato. Sem
  // esta linha a timeline mostrava a abertura e escondia o desfecho.
  for (const n of f.negocios) {
    if (!n.closed_at) continue;
    const valor = n.valor == null ? "" : ` ? ${n.valor.toLocaleString("pt-BR", { style: "currency", currency: n.moeda || "BRL", maximumFractionDigits: 0 })}`;
    push(n.closed_at, {
      id: `deal-closed-${n.id}`,
      action: `Negocio fechado${n.title ? `: ${n.title}` : ""}`,
      type: "qualification",
      detail: `Desfecho registrado no CRM${valor}`,
    });
  }

  for (const a of f.atividades) {
    push(a.created_at, {
      id: `activity-${a.id}`,
      action: a.title ?? "Atividade no negócio",
      type: "qualification",
      detail: corta(a.content) || a.type || "",
    });
  }

  for (const t of f.tarefas) {
    push(t.due_at ?? t.created_at, {
      id: `task-${t.id}`,
      action: `${t.completed ? "Tarefa concluída" : "Tarefa"}: ${t.title}`,
      type: "workflow",
      detail: corta(t.description) || (t.completed ? "Concluída" : "Pendente"),
    });
  }

  for (const h of f.scores) {
    push(h.created_at, {
      id: `score-${h.id}`,
      action: `Score ${h.score_anterior ?? "—"} → ${h.score_novo ?? "—"}`,
      type: "qualification",
      detail: h.origem ? `Recalculado por ${h.origem}` : "Score recalculado",
    });
  }

  for (const n of f.nps) {
    push(n.responded_at ?? null, {
      id: `nps-${n.id}`,
      action: `NPS ${n.score ?? "—"}`,
      type: "engagement",
      detail: corta(n.comment) || "Resposta de satisfação",
    });
  }

  if (f.ciclo?.estagio && f.ciclo?.em) {
    push(f.ciclo.em, {
      id: "lifecycle",
      action: `Estágio de ciclo de vida: ${f.ciclo.estagio}`,
      type: "qualification",
      detail: "Classificação automática da conta",
    });
  }

  if (f.enriquecida) {
    push(null, {
      id: "enrichment",
      action: "Empresa enriquecida",
      type: "enrichment",
      detail: `${f.contatos} contato(s) encontrado(s)`,
    });
  }

  if (f.criadaEm) {
    push(f.criadaEm, {
      id: "created",
      action: "Empresa adicionada",
      type: "discovery",
      detail: "Registro criado no LUX IA",
    });
  }

  return itens.sort((a, b) => b.ts - a.ts).slice(0, limite).map((i) => i.entry);
};
