<<<<<<< HEAD
// Timeline do decisor (E100 do plano de 2026-12-25, gap G02-B3 do
// `docs/auditoria-planejado/02-gaps-enterprise.md`).
//
// Antes o cartão do contato mostrava só o cadastro: quem era a pessoa, cargo,
// e-mail e score. O histórico — campanhas que recebeu, negócios em que é o
// contato principal, atividades desses negócios, toques de LinkedIn e o
// consentimento de LGPD — já estava gravado no banco e não aparecia em lugar
// nenhum. O vendedor ligava sem saber que a pessoa abriu três e-mails e recusou
// contato.
//
// Reaproveita o formato da timeline da empresa (`CompanyTimelineEntry`) para as
// duas telas mostrarem o mesmo componente visual, e as mesmas regras de corte e
// ordenação. Não cria tabela: todas as fontes já existem.

import { EVENTO_CAMPANHA, type CompanyTimelineEntry } from "@/lib/companyTimeline";

export type { CompanyTimelineEntry };

/** Finalidade de consentimento em linguagem de quem lê a tela, não de LGPD. */
export const FINALIDADE_CONSENTIMENTO: Record<string, string> = {
  marketing: "Comunicação de marketing",
  email_marketing: "Comunicação de marketing",
  marketing_email: "Comunicação de marketing",
  marketing_whatsapp: "WhatsApp marketing",
  marketing_sms: "SMS marketing",
  enriquecimento: "Enriquecimento de dados",
  analytics: "Analytics",
  compartilhamento: "Compartilhamento com terceiros",
  compartilhamento_terceiros: "Compartilhamento com terceiros",
  comunicacao: "Comunicação",
  prospeccao: "Prospecção comercial",
  contato: "Contato comercial",
  dados_pessoais: "Uso de dados pessoais",
};

/** Tipo de atividade do negócio, do jeito que está gravado em `deal_activities`. */
=======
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

>>>>>>> refs/tmp/pr825
export const TOQUE_LABEL: Record<string, string> = {
  call: "Ligação registrada",
  email: "E-mail enviado manualmente",
  meeting: "Reunião realizada",
  linkedin: "Toque no LinkedIn",
  note: "Anotação no negócio",
  stage_change: "Mudança de etapa",
};

<<<<<<< HEAD
/** Status de consentimento e o que ele significa na prática. */
export const STATUS_CONSENTIMENTO: Record<string, { acao: string; tipo: string }> = {
  granted: { acao: "Consentimento concedido", tipo: "consent" },
  concedido: { acao: "Consentimento concedido", tipo: "consent" },
  ativo: { acao: "Consentimento concedido", tipo: "consent" },
  revoked: { acao: "Consentimento revogado", tipo: "consent-gap" },
  revogado: { acao: "Consentimento revogado", tipo: "consent-gap" },
  denied: { acao: "Consentimento negado", tipo: "consent-gap" },
  negado: { acao: "Consentimento negado", tipo: "consent-gap" },
};

export interface FonteTimelineContato {
  /** Linhas de `campaign_recipients` do contato, já com o nome da campanha. */
  campanhas: {
    id: string;
    sent_at: string | null;
    replied_at: string | null;
    bounced_at: string | null;
    unsubscribed_at: string | null;
    first_opened_at: string | null;
    first_clicked_at: string | null;
    campaign_id: string | null;
    campanha?: string | null;
  }[];
  /** Eventos de `campaign_events` desses destinatários. */
  eventos: { id: string; event_type: string; occurred_at: string; url: string | null; campanha?: string | null }[];
  /** Negócios em que o contato é o contato principal (`deals.stakeholder_id`). */
=======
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
>>>>>>> refs/tmp/pr825
  negocios: {
    id: string;
    title: string | null;
    created_at: string;
    closed_at?: string | null;
<<<<<<< HEAD
    valor?: number | null;
    moeda?: string | null;
  }[];
  /** Atividades desses negócios (`deal_activities`). */
  atividades: { id: string; title: string | null; content: string | null; type: string | null; created_at: string }[];
  /** Registros de `consent_records` do contato. */
  consentimentos: {
    id: string;
    finalidade: string | null;
    status: string | null;
    created_at: string;
    origem?: string | null;
  }[];
  /** Dados do próprio cadastro, para fechar a timeline. */
  criadoEm: string | null;
  ultimoContatoEm?: string | null;
}

const fmtData = (iso: string) =>
  new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" });

/** Corta texto longo para caber numa linha de detalhe. */
export const cortaTexto = (texto: string | null | undefined, limite = 90): string => {
=======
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
>>>>>>> refs/tmp/pr825
  if (!texto) return "";
  const limpo = texto.replace(/\s+/g, " ").trim();
  return limpo.length > limite ? `${limpo.slice(0, limite - 1)}…` : limpo;
};

/**
<<<<<<< HEAD
 * Junta as fontes do contato numa timeline única, da mais recente para a mais
 * antiga, cortada em `limite` eventos.
 *
 * Um destinatário de campanha rende mais de uma linha de propósito: enviado,
 * respondido, devolvido e descadastro são fatos diferentes e o vendedor precisa
 * ver a ordem em que aconteceram. Quando `campaign_events` traz o mesmo fato que
 * `campaign_recipients` (os dois têm a data de abertura), fica só o evento, e o
 * destinatário serve de reserva para campanhas antigas gravadas sem evento.
 */
export const montarTimelineContato = (f: FonteTimelineContato, limite = 60): CompanyTimelineEntry[] => {
  const itens: { entry: CompanyTimelineEntry; ts: number }[] = [];
  const push = (iso: string | null | undefined, entry: Omit<CompanyTimelineEntry, "date">) => {
    // Sem data não há evento: os campos opcionais de destinatário vêm nulos em
    // quase todo contato e entravam como linha "—".
    if (!iso) return;
    const ts = Date.parse(iso);
    itens.push({ entry: { ...entry, date: !isNaN(ts) ? fmtData(iso) : "—" }, ts: isNaN(ts) ? -Infinity : ts });
  };

  // Eventos de campanha: a fonte mais detalhada, então vem primeiro.
  const eventosPorTipo = new Set(f.eventos.map((e) => e.event_type));
=======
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

>>>>>>> refs/tmp/pr825
  for (const e of f.eventos) {
    const meta = EVENTO_CAMPANHA[e.event_type];
    push(e.occurred_at, {
      id: `event-${e.id}`,
      action: meta?.acao ?? `Evento de campanha: ${e.event_type}`,
      type: meta?.tipo ?? "outreach",
<<<<<<< HEAD
      detail: [e.campanha, e.url ? cortaTexto(e.url) : null].filter(Boolean).join(" · ") || "Campanha de e-mail",
    });
  }

  for (const c of f.campanhas) {
    const nome = c.campanha ?? "Campanha de e-mail";
    if (!eventosPorTipo.has("sent")) {
      push(c.sent_at, { id: `recipient-sent-${c.id}`, action: "E-mail enviado", type: "outreach", detail: nome });
    }
    if (!eventosPorTipo.has("reply")) {
      push(c.replied_at, { id: `recipient-reply-${c.id}`, action: "Resposta recebida", type: "engagement", detail: nome });
    }
    if (!eventosPorTipo.has("bounce")) {
      push(c.bounced_at, { id: `recipient-bounce-${c.id}`, action: "E-mail devolvido", type: "outreach", detail: nome });
    }
    if (!eventosPorTipo.has("unsubscribe")) {
      push(c.unsubscribed_at, {
        id: `recipient-unsub-${c.id}`,
        action: "Descadastro solicitado",
        type: "opt-out",
        detail: nome,
=======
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
>>>>>>> refs/tmp/pr825
      });
    }
  }

<<<<<<< HEAD
  // Negócio aberto e fechado são linhas distintas, como na timeline da empresa:
  // só a abertura esconderia o desfecho.
  for (const n of f.negocios) {
    push(n.created_at, {
      id: `deal-${n.id}`,
      action: `Negócio aberto${n.title ? `: ${n.title}` : ""}`,
      type: "qualification",
      detail: "Este contato é o contato principal do negócio",
    });
    if (!n.closed_at) continue;
    const valor =
      n.valor == null
        ? ""
        : ` · ${n.valor.toLocaleString("pt-BR", { style: "currency", currency: n.moeda || "BRL", maximumFractionDigits: 0 })}`;
    push(n.closed_at, {
      id: `deal-closed-${n.id}`,
      action: `Negócio fechado${n.title ? `: ${n.title}` : ""}`,
      type: "qualification",
      detail: `Desfecho registrado no CRM${valor}`,
    });
  }

  // Tipo conhecido vira o rótulo comercial ("Toque no LinkedIn"); tipo novo ou
  // nulo cai no título que a pessoa escreveu, e nunca numa linha "Atividade".
=======
>>>>>>> refs/tmp/pr825
  for (const a of f.atividades) {
    const toque = a.type ? TOQUE_LABEL[a.type] : undefined;
    push(a.created_at, {
      id: `activity-${a.id}`,
<<<<<<< HEAD
      action: toque ?? a.title ?? "Atividade no negócio",
      type: a.type === "stage_change" ? "workflow" : "qualification",
      detail: cortaTexto([toque ? a.title : null, a.content].filter(Boolean).join(" · ")) || a.type || "",
=======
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
>>>>>>> refs/tmp/pr825
    });
  }

  for (const c of f.consentimentos) {
<<<<<<< HEAD
    const meta = STATUS_CONSENTIMENTO[(c.status ?? "").toLowerCase()];
    const finalidade =
      FINALIDADE_CONSENTIMENTO[(c.finalidade ?? "").toLowerCase()] ?? c.finalidade ?? "Uso de dados pessoais";
    push(c.created_at, {
      id: `consent-${c.id}`,
      action: meta?.acao ?? `Consentimento: ${c.status ?? "sem status"}`,
      // Revogação/negativa saem em família própria: quem lê precisa enxergar o
      // bloqueio, não confundir com uma autorização.
      type: meta?.tipo ?? "consent",
      detail: [finalidade, c.origem].filter(Boolean).join(" · "),
    });
  }

  // `last_contacted_at` quase nunca é preenchido; sem esta guarda entrava uma
  // linha "Último contato" sem data em todo contato.
  if (f.ultimoContatoEm) {
    push(f.ultimoContatoEm, {
      id: "last-contact",
      action: "Último contato registrado",
      type: "engagement",
      detail: "Data marcada no cadastro do contato",
    });
  }

  if (f.criadoEm) {
    push(f.criadoEm, {
      id: "created",
      action: "Contato adicionado",
      type: "discovery",
      detail: "Registro criado no LUX IA",
    });
  }

  return itens
    .sort((a, b) => b.ts - a.ts)
    .slice(0, limite)
    .map((i) => i.entry);
};

/** Consentimento vigente por finalidade: o último evento de cada uma vence. */
export const consentimentoVigente = (
  registros: FonteTimelineContato["consentimentos"],
): { finalidade: string; status: string; em: string | null }[] => {
  const vistos = new Set<string>();
  const vigentes: { finalidade: string; status: string; em: string }[] = [];
  for (const c of registros) {
    const finalidade = c.finalidade ?? "dados_pessoais";
    if (vistos.has(finalidade)) continue;
    vistos.add(finalidade);
    vigentes.push({ finalidade, status: c.status ?? "sem status", em: c.created_at });
  }
  return vigentes;
};

/**
 * Resumo de uma linha para o cabeçalho do cartão: quantos toques a pessoa
 * recebeu e se algum canal está bloqueado. Responde "posso mandar e-mail para
 * essa pessoa?" sem abrir a gaveta.
 */
export const resumoDoContato = (f: FonteTimelineContato): {
  campanhas: number;
  aberturas: number;
  respostas: number;
  bloqueado: boolean;
  motivoBloqueio: string | null;
} => {
  const aberturas = f.eventos.filter((e) => e.event_type === "open").length;
  const respostas =
    f.campanhas.filter((c) => !!c.replied_at).length + f.eventos.filter((e) => e.event_type === "reply").length;

  const descadastrou =
    f.campanhas.some((c) => !!c.unsubscribed_at) || f.eventos.some((e) => e.event_type === "unsubscribe");
  const revogado = consentimentoVigente(f.consentimentos).some(
    (c) => STATUS_CONSENTIMENTO[c.status.toLowerCase()]?.tipo === "consent-gap",
  );

  const motivoBloqueio = descadastrou
    ? "Pediu descadastro"
    : revogado
      ? "Consentimento revogado"
      : f.campanhas.some((c) => !!c.bounced_at)
        ? "E-mail devolveu"
        : null;

  return {
    campanhas: f.campanhas.length,
    aberturas,
    respostas,
    bloqueado: !!motivoBloqueio,
    motivoBloqueio,
  };
};
=======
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
>>>>>>> refs/tmp/pr825
