// Linha do tempo do contato (G02-B3 do `docs/auditoria-planejado/02-gaps-enterprise.md`).
//
// A timeline da empresa já existia (`companyTimeline.ts`), mas o vendedor antes
// de ligar precisa da conversa com a *pessoa*: o que ela recebeu e clicou nas
// campanhas, em quais negócios ela apareceu (e o que foi registrado neles), os
// toques feitos de LinkedIn e o que ela consentiu ou revogou. Tudo já está
// gravado em `campaign_events`, `deal_activities` e `consent_records`; este
// módulo só junta as fontes na mesma ordem e no mesmo formato da timeline da
// empresa, reaproveitando `CompanyTimelineEntry` e `EVENTO_CAMPANHA`.
import { EVENTO_CAMPANHA, type CompanyTimelineEntry } from "@/lib/companyTimeline";

/** Uma mensagem de campanha recebida pelo contato (`campaign_recipients`). */
export interface EnvioDeCampanha {
  id: string;
  campaign_id: string | null;
  sent_at: string | null;
  campanha?: string | null;
}

/** Evento de campanha do contato: aberto, clicado, respondido… */
export interface EventoDoContato {
  id: string;
  recipient_id: string | null;
  event_type: string;
  occurred_at: string;
  url: string | null;
  campanha?: string | null;
}

/** Negócio em que o contato aparece como decisor. */
export interface NegocioDoContato {
  id: string;
  title: string | null;
  created_at: string;
  closed_at?: string | null;
  valor?: number | null;
  moeda?: string | null;
}

/** Atividade registrada num negócio do contato (`deal_activities`). */
export interface AtividadeDoNegocio {
  id: string;
  title: string;
  content: string | null;
  type: string | null;
  created_at: string;
}

/** Evento de consentimento (LGPD) do contato, append-only. */
export interface ConsentimentoDoContato {
  id: string;
  finalidade: string;
  status: string;
  base_legal: string | null;
  origem: string | null;
  created_at: string;
}

export interface FonteTimelineContato {
  envios: EnvioDeCampanha[];
  eventos: EventoDoContato[];
  negocios: NegocioDoContato[];
  atividades: AtividadeDoNegocio[];
  consentimentos: ConsentimentoDoContato[];
}

/** Rótulo curto do tipo de atividade do CRM, do jeito que o editor grava. */
export const ATIVIDADE_ROTULO: Record<string, string> = {
  call: "Ligação",
  meeting: "Reunião",
  linkedin: "Toque no LinkedIn",
  whatsapp: "Mensagem no WhatsApp",
  sms: "SMS",
  email: "E-mail",
  note: "Anotação",
};

const BASE_LEGAL_ROTULO: Record<string, string> = {
  consentimento: "Consentimento",
  legitimo_interesse: "Legítimo interesse",
  execucao_contrato: "Execução de contrato",
  obrigacao_legal: "Obrigação legal",
};

const ORIGEM_ROTULO: Record<string, string> = {
  formulario: "Formulário",
  importacao: "Importação",
  api: "API",
  manual: "Registro manual",
  descadastro: "Descadastro",
  contrato: "Contrato",
};

const FINALIDADE_ROTULO: Record<string, string> = {
  marketing_email: "E-mail marketing",
  marketing_whatsapp: "WhatsApp marketing",
  marketing_sms: "SMS marketing",
  enriquecimento: "Enriquecimento de dados",
  analytics: "Analytics",
  compartilhamento_terceiros: "Compartilhamento com terceiros",
};

const fmtData = (iso: string) =>
  new Date(iso).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" });

const corta = (texto: string | null | undefined, limite = 90): string => {
  if (!texto) return "";
  const limpo = texto.replace(/\s+/g, " ").trim();
  return limpo.length > limite ? `${limpo.slice(0, limite - 1)}…` : limpo;
};

const valorEmTexto = (n: NegocioDoContato): string =>
  n.valor == null
    ? ""
    : ` — ${n.valor.toLocaleString("pt-BR", { style: "currency", currency: n.moeda || "BRL", maximumFractionDigits: 0 })}`;

/**
 * Junta as fontes do contato numa timeline única, da mais recente para a mais
 * antiga, cortada em `limite` eventos. Datas inválidas caem para o fim em vez
 * de quebrar a ordenação; eventos sem `recipient_id` conhecido não são
 * atribuídos a ninguém.
 */
export const montarTimelineDoContato = (f: FonteTimelineContato, limite = 60): CompanyTimelineEntry[] => {
  const itens: { entry: CompanyTimelineEntry; ts: number }[] = [];
  const push = (iso: string | null | undefined, entry: Omit<CompanyTimelineEntry, "date">) => {
    const ts = iso ? Date.parse(iso) : NaN;
    itens.push({ entry: { ...entry, date: iso && !isNaN(ts) ? fmtData(iso) : "—" }, ts: isNaN(ts) ? -Infinity : ts });
  };

  for (const e of f.envios) {
    push(e.sent_at, {
      id: `envio-${e.id}`,
      action: e.campanha ? `Campanha enviada: ${e.campanha}` : "Campanha enviada",
      type: "outreach",
      detail: "Mensagem enviada para este contato",
    });
  }

  for (const e of f.eventos) {
    const meta = EVENTO_CAMPANHA[e.event_type];
    push(e.occurred_at, {
      id: `evento-contato-${e.id}`,
      action: meta?.acao ?? `Evento de campanha: ${e.event_type}`,
      type: meta?.tipo ?? "outreach",
      detail: [e.campanha, e.url ? corta(e.url) : null].filter(Boolean).join(" · ") || "Campanha de e-mail",
    });
  }

  for (const n of f.negocios) {
    push(n.created_at, {
      id: `negocio-contato-${n.id}`,
      action: `Negócio aberto${n.title ? `: ${n.title}` : ""}`,
      type: "qualification",
      detail: "Contato registrado como decisor",
    });
    if (n.closed_at) {
      push(n.closed_at, {
        id: `negocio-fechado-contato-${n.id}`,
        action: `Negócio fechado${n.title ? `: ${n.title}` : ""}`,
        type: "qualification",
        detail: `Desfecho registrado no CRM${valorEmTexto(n)}`,
      });
    }
  }

  for (const a of f.atividades) {
    const tipo = a.type ? ATIVIDADE_ROTULO[a.type] : null;
    push(a.created_at, {
      id: `atividade-contato-${a.id}`,
      action: tipo ? `${tipo}: ${a.title}` : a.title,
      type: "qualification",
      detail: corta(a.content) || (tipo ?? ""),
    });
  }

  for (const c of f.consentimentos) {
    const finalidade = FINALIDADE_ROTULO[c.finalidade] ?? c.finalidade;
    const concedido = c.status === "concedido";
    push(c.created_at, {
      id: `consentimento-${c.id}`,
      action: `Consentimento ${concedido ? "concedido" : "revogado"}: ${finalidade}`,
      type: "workflow",
      detail: [
        c.base_legal ? BASE_LEGAL_ROTULO[c.base_legal] ?? c.base_legal : null,
        c.origem ? ORIGEM_ROTULO[c.origem] ?? c.origem : null,
      ]
        .filter(Boolean)
        .join(" · "),
    });
  }

  return itens
    .sort((a, b) => b.ts - a.ts)
    .slice(0, limite)
    .map((i) => i.entry);
};
