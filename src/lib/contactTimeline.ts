import { EVENTO_CAMPANHA, type CompanyTimelineEntry } from "./companyTimeline";

/**
 * Timeline do decisor (G02-B3) — o vendedor vê a conversa inteira com a pessoa
 * antes de ligar. Reaproveita o formato e os rótulos de `companyTimeline` para
 * que o histórico do contato e o da empresa falem a mesma língua.
 *
 * Não existe tabela nova: os toques de LinkedIn são atividades do negócio
 * (`deal_activities.type = 'linkedin'`, ver `useNextBestActions`) e o
 * consentimento vem de `consent_records`, filtrado pelo e-mail do titular.
 */

export const TOQUE_LABEL: Record<string, string> = {
  call: "Ligação registrada",
  email: "E-mail enviado manualmente",
  meeting: "Reunião realizada",
  linkedin: "Toque no LinkedIn",
  note: "Anotação no negócio",
  stage_change: "Mudança de etapa",
};

export const CONSENTIMENTO_LABEL: Record<string, string> = {
  marketing_email: "E-mail marketing",
  marketing_whatsapp: "WhatsApp marketing",
  marketing_sms: "SMS marketing",
  enriquecimento: "Enriquecimento de dados",
  analytics: "Analytics",
  compartilhamento_terceiros: "Compartilhamento com terceiros",
};

export interface FonteTimelineContato {
  /** `campaign_events` do contato (enviado/aberto/clicado/respondido). */
  eventos: {
    id: string;
    event_type: string;
    occurred_at: string;
    url: string | null;
    campanha?: string | null;
  }[];
  /** Negócios em que o contato é o decisor (`deals.stakeholder_id`). */
  negocios: {
    id: string;
    title: string | null;
    created_at: string;
    closed_at?: string | null;
  }[];
  /** Atividades registradas nesses negócios. */
  atividades: {
    id: string;
    title: string | null;
    content: string | null;
    type: string | null;
    created_at: string;
    deal_id: string;
  }[];
  /** Eventos de consentimento (LGPD) do titular. */
  consentimentos: {
    id: string;
    finalidade: string;
    status: string;
    created_at: string;
  }[];
  /** Primeiro registro do contato na base (`stakeholders.created_at`). */
  criadoEm: string | null;
}

const fmtData = (iso: string) =>
  new Date(iso).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

export const cortaTexto = (
  texto: string | null | undefined,
  limite = 90,
): string => {
  if (!texto) return "";
  const limpo = texto.replace(/\s+/g, " ").trim();
  return limpo.length > limite ? `${limpo.slice(0, limite - 1)}…` : limpo;
};

/**
 * Junta as fontes do contato numa lista única, da mais recente para a mais
 * antiga. Igual a `montarTimeline`: data inválida cai para o fim em vez de
 * quebrar a ordenação.
 */
export const montarTimelineDoContato = (
  f: FonteTimelineContato,
  limite = 60,
): CompanyTimelineEntry[] => {
  const itens: { entry: CompanyTimelineEntry; ts: number }[] = [];
  const push = (
    iso: string | null | undefined,
    entry: Omit<CompanyTimelineEntry, "date">,
  ) => {
    const ts = iso ? Date.parse(iso) : NaN;
    itens.push({
      entry: { ...entry, date: iso && !isNaN(ts) ? fmtData(iso) : "—" },
      ts: isNaN(ts) ? -Infinity : ts,
    });
  };

  if (f.criadoEm) {
    push(f.criadoEm, {
      id: "contato-criado",
      action: "Contato cadastrado",
      type: "discovery",
      detail: "",
    });
  }

  for (const e of f.eventos) {
    const meta = EVENTO_CAMPANHA[e.event_type];
    push(e.occurred_at, {
      id: `event-${e.id}`,
      action: meta?.acao ?? `Evento de campanha: ${e.event_type}`,
      type: meta?.tipo ?? "outreach",
      detail: [e.campanha, cortaTexto(e.url)].filter(Boolean).join(" · "),
    });
  }

  const tituloDoNegocio = new Map(
    f.negocios.map((n) => [n.id, n.title ?? "Negócio"] as const),
  );

  for (const n of f.negocios) {
    push(n.created_at, {
      id: `deal-${n.id}`,
      action: "Negócio aberto",
      type: "deal",
      detail: n.title ?? "",
    });
    if (n.closed_at) {
      push(n.closed_at, {
        id: `deal-fechado-${n.id}`,
        action: "Negócio fechado",
        type: "deal",
        detail: n.title ?? "",
      });
    }
  }

  for (const a of f.atividades) {
    const toque = a.type ? TOQUE_LABEL[a.type] : undefined;
    push(a.created_at, {
      id: `activity-${a.id}`,
      action: toque ?? a.title ?? "Atividade registrada",
      type:
        a.type === "stage_change" || a.type === "system"
          ? "workflow"
          : "acquisition",
      detail: [
        a.title && toque ? a.title : null,
        tituloDoNegocio.get(a.deal_id),
        cortaTexto(a.content),
      ]
        .filter(Boolean)
        .join(" · "),
    });
  }

  for (const c of f.consentimentos) {
    push(c.created_at, {
      id: `consent-${c.id}`,
      action:
        c.status === "revogado"
          ? "Consentimento revogado"
          : "Consentimento concedido",
      type: "compliance",
      detail: CONSENTIMENTO_LABEL[c.finalidade] ?? c.finalidade,
    });
  }

  itens.sort((a, b) => b.ts - a.ts);
  return itens.slice(0, limite).map((i) => i.entry);
};

/** Último toque comercial do contato, para o resumo do cartão. */
export const ultimoContato = (
  timeline: CompanyTimelineEntry[],
): CompanyTimelineEntry | null =>
  timeline.find((e) => e.type === "outreach" || e.type === "engagement") ??
  null;

/**
 * Resumo de uma linha para o cabeçalho do cartão: se a pessoa pediu descadastro
 * ou revogou o consentimento, o vendedor precisa saber ANTES de escrever. A
 * pergunta é "posso mandar e-mail para essa pessoa?" sem abrir a gaveta.
 *
 * Regra de bloqueio, na ordem em que acontece na prática:
 * 1. pediu descadastro (`unsubscribe`) — vale mesmo que tenha consentimento;
 * 2. consentimento revogado — art. 8º, §5º da LGPD;
 * 3. o e-mail devolveu (`bounce`) — o endereço não existe mais.
 */
export const resumoDoContato = (
  f: FonteTimelineContato,
): {
  aberturas: number;
  respostas: number;
  bloqueado: boolean;
  motivoBloqueio: string | null;
} => {
  const aberturas = f.eventos.filter((e) => e.event_type === "open").length;
  const respostas = f.eventos.filter((e) => e.event_type === "reply").length;

  const descadastrou = f.eventos.some((e) => e.event_type === "unsubscribe");
  const revogado = f.consentimentos.some((c) => c.status === "revogado");
  const devolveu = f.eventos.some((e) => e.event_type === "bounce");

  const motivoBloqueio = descadastrou
    ? "Pediu descadastro"
    : revogado
      ? "Consentimento revogado"
      : devolveu
        ? "E-mail devolveu"
        : null;

  return {
    aberturas,
    respostas,
    bloqueado: !!motivoBloqueio,
    motivoBloqueio,
  };
};
