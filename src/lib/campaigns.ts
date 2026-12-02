/**
 * Etapa 108 (achado G29-2): transicoes validas de campanha num unico lugar.
 *
 * O botao da tela era uma alternancia de dois estados ("active" <-> qualquer
 * outra coisa) numa entidade que tem quatro. Consequencia: rascunho virava
 * ativa por um clique e, pior, campanha CONCLUIDA voltava a ativa e recomecava
 * a disparar e-mail para a base.
 *
 * Regra: concluida e terminal. Para redisparar, duplique a campanha -- assim o
 * historico de envio da campanha original continua intacto.
 */
export type CampaignStatus = "active" | "paused" | "draft" | "completed";

const TRANSITIONS: Record<CampaignStatus, readonly CampaignStatus[]> = {
  draft: ["active"],
  paused: ["active"],
  active: ["paused", "completed"],
  completed: [],
};

const LABEL: Record<CampaignStatus, string> = {
  draft: "Rascunho",
  paused: "Pausada",
  active: "Ativa",
  completed: "Concluida",
};

export function isCampaignStatus(value: unknown): value is CampaignStatus {
  return typeof value === "string" && value in TRANSITIONS;
}

export interface CampaignTransitionResult {
  allowed: boolean;
  reason?: string;
}

export function checkCampaignTransition(
  from: string | null | undefined,
  to: CampaignStatus,
): CampaignTransitionResult {
  // Valor desconhecido no banco (legado ou erro de digitacao): nunca bloqueia
  // uma correcao manual -- mas so deixa entrar num estado conhecido.
  if (!isCampaignStatus(from)) return { allowed: true };

  if (from === to) return { allowed: true };

  if (TRANSITIONS[from].includes(to)) return { allowed: true };

  if (from === "completed") {
    return {
      allowed: false,
      reason:
        "Campanha concluida nao volta a ativa. Para disparar de novo, duplique a campanha.",
    };
  }

  return {
    allowed: false,
    reason: `Nao e possivel ir de ${LABEL[from]} para ${LABEL[to]}.`,
  };
}

/** Rotulo do botao de alternancia, ou null quando nao ha acao possivel. */
export function campaignToggleAction(
  from: string | null | undefined,
): { label: string; next: CampaignStatus } | null {
  if (!isCampaignStatus(from)) return { label: "Ativar", next: "active" };
  if (from === "active") return { label: "Pausar", next: "paused" };
  if (from === "paused" || from === "draft")
    return { label: "Ativar", next: "active" };
  return null;
}

/**
 * Etapa 108, segunda metade da verificacao: "campanha sem sequencia nao ativa
 * e mostra o motivo". A sequencia e um jsonb livre (`campaigns.sequence`), e
 * `supabase/functions/campaign-dispatch/index.ts` so considera etapa de
 * e-mail o que nao e espera (`wait`/`delay`). Campanha so com espera, com
 * sequencia vazia ou com sequencia ausente nao tem o que enviar: ativar so
 * criaria campanha "ativa" que nunca dispara.
 */
export function campaignHasEmailStep(sequence: unknown): boolean {
  if (!Array.isArray(sequence)) return false;
  return sequence.some((step) => {
    if (!step || typeof step !== "object") return false;
    const tipo = String((step as { type?: unknown }).type ?? "").toLowerCase();
    return tipo !== "wait" && tipo !== "delay";
  });
}

/** Pode ativar? Exige ao menos uma etapa de e-mail na sequencia. */
export function checkCampaignActivation(
  sequence: unknown,
): CampaignTransitionResult {
  if (campaignHasEmailStep(sequence)) return { allowed: true };
  return {
    allowed: false,
    reason:
      "Campanha sem etapa de e-mail na sequencia nao pode ser ativada. Edite a campanha e inclua um e-mail.",
  };
}
