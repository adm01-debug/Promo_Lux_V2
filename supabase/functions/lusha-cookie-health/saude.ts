/**
 * Classificacao da saude do cookie da Lusha, isolada do Deno para ser testada.
 *
 * O cookie e a credencial das buscas de decisor: quando ele vence, a busca para
 * de funcionar sem aviso. A regra que decide "saudavel / expirando / vencido /
 * erro" e o que alimenta o aviso do painel, entao ela precisa de prova.
 */

export type StatusCookie = "healthy" | "expiring_soon" | "expired" | "error";

/** Uma semana de antecedencia: tempo para alguem renovar antes de parar. */
export const DIAS_DE_AVISO = 7;

const MS_POR_DIA = 86_400_000;

export interface RegistroCookie {
  health_status: string | null;
  health_error: string | null;
  atualizado_em: string | null;
  expires_at: string | null;
}

export interface SaudeDoCookie {
  status: StatusCookie;
  message: string;
  days_since_update: number | null;
  expires_in_days: number | null;
}

/** Dias entre agora e a data. Positivo = futuro; negativo = passado. */
const emDias = (alvo: string | null, agora: number): number | null => {
  if (!alvo) return null;
  const t = new Date(alvo).getTime();
  if (!Number.isFinite(t)) return null;
  return Math.floor((t - agora) / MS_POR_DIA);
};

/**
 * Deriva o status: o que o servico de saude do cookie diz, corrigido pela data
 * de expiracao real. Data vencida sempre ganha de "saudavel" -- confiar so no
 * health_status esconderia um cookie que ja morreu.
 */
export function classificarCookie(
  registro: RegistroCookie,
  agora: number = Date.now(),
): SaudeDoCookie {
  // Dias desde a atualizacao olham para tras; expiracao olha para frente.
  const daysSinceUpdate = emDias(registro.atualizado_em, agora);
  const diasDesdeUpdate = daysSinceUpdate === null ? null : Math.abs(daysSinceUpdate);
  const expiresInDays = emDias(registro.expires_at, agora);

  let status: StatusCookie = "healthy";
  if (registro.health_status === "expired" || (expiresInDays !== null && expiresInDays < 0)) {
    status = "expired";
  } else if (registro.health_status === "error") {
    status = "error";
  } else if (
    registro.health_status === "expiring_soon" ||
    (expiresInDays !== null && expiresInDays <= DIAS_DE_AVISO)
  ) {
    status = "expiring_soon";
  }

  const messages: Record<StatusCookie, string> = {
    healthy: "Cookie Lusha saudável.",
    expiring_soon: `Cookie Lusha expira em ${expiresInDays ?? "?"} dia(s). Renove em breve.`,
    expired: "Cookie Lusha expirado. Renovação necessária para novas buscas.",
    error: registro.health_error ?? "Cookie Lusha com erro. Verifique o vault.",
  };

  return {
    status,
    message: messages[status],
    days_since_update: diasDesdeUpdate,
    expires_in_days: expiresInDays,
  };
}
