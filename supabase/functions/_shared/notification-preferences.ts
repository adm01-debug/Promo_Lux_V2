/**
 * Item 54 (reverificacao 2026-12-05): as preferencias de notificacao existiam
 * (tela de Configuracoes -> `profiles.notification_prefs`), eram salvas e
 * nada as lia. O usuario desligava "Sinais de intencao" e continuava
 * recebendo; a tela prometia um controle que nao existia.
 *
 * Uma unica porta: todo produtor de notificacao pergunta para esta funcao se
 * aquele usuario quer aquele tipo de aviso. Preferencia ausente herda o
 * padrao da coluna (tudo ligado menos o relatorio semanal).
 */

export type NotificationPrefKey =
  | "email_notifs"
  | "signal_notifs"
  | "scrape_notifs"
  | "weekly_report"
  | "enrichment_notifs"
  | "task_notifs";

export interface NotificationPrefs {
  email_notifs: boolean;
  signal_notifs: boolean;
  scrape_notifs: boolean;
  weekly_report: boolean;
  /** A-058: avisos que nascem no banco (gatilho de enriquecimento e cron de tarefas). */
  enrichment_notifs: boolean;
  task_notifs: boolean;
}

/** Mesmo padrao do DEFAULT da coluna `profiles.notification_prefs`. */
export const NOTIFICATION_PREFS_DEFAULT: NotificationPrefs = {
  email_notifs: true,
  signal_notifs: true,
  scrape_notifs: true,
  weekly_report: false,
  enrichment_notifs: true,
  task_notifs: true,
};

/**
 * Tipo gravado em `notifications.type` -> preferencia que o governa.
 * `system` (DLQ, watchdog, falha de automacao, SLA) fica de fora de proposito:
 * e alerta operacional de falha, silenciar esconderia incidente.
 */
const TIPO_PARA_PREFERENCIA: Record<string, NotificationPrefKey> = {
  signal: "signal_notifs",
  sinais: "signal_notifs",
  scrape: "scrape_notifs",
  scraping: "scrape_notifs",
  scrape_completed: "scrape_notifs",
  weekly_report: "weekly_report",
  relatorio_semanal: "weekly_report",
  email: "email_notifs",
  enrichment: "enrichment_notifs",
  task_due: "task_notifs",
};

interface SupaLike {
  from: (t: string) => unknown;
}

// `public.profiles` tem `id` (= auth.users.id); nao existe `user_id`.
// Enquanto o select pedia `user_id`, o PostgREST respondia erro e o filtro
// caia no fallback "avisar todo mundo" — a preferencia nao valia nada.
type PerfilRow = { id: string; notification_prefs: unknown };

type ClientMin = {
  from: (t: string) => {
    select: (c: string) => {
      in: (
        col: string,
        vals: string[],
      ) => PromiseLike<{ data: PerfilRow[] | null; error: { message: string } | null }>;
    };
  };
};

function prefsDoPerfil(raw: unknown): NotificationPrefs {
  const obj = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const merged = { ...NOTIFICATION_PREFS_DEFAULT };
  for (const k of Object.keys(NOTIFICATION_PREFS_DEFAULT) as NotificationPrefKey[]) {
    if (typeof obj[k] === "boolean") merged[k] = obj[k] as boolean;
  }
  return merged;
}

export function notificacaoPermitida(
  tipo: string,
  prefs: NotificationPrefs | Record<string, unknown> | null | undefined,
): boolean {
  const chave = TIPO_PARA_PREFERENCIA[tipo];
  if (!chave) return true;
  if (!prefs) return NOTIFICATION_PREFS_DEFAULT[chave];
  const valor = (prefs as Record<string, unknown>)[chave];
  return typeof valor === "boolean" ? valor : NOTIFICATION_PREFS_DEFAULT[chave];
}

/**
 * Filtra uma lista de destinatarios pela preferencia de cada um.
 * Erro de leitura NAO silencia: cai no padrao (avisar). Perder aviso por
 * falha de rede e pior que entregar um a mais.
 */
export async function filtrarPorPreferencia(
  supabase: ClientMin | SupaLike,
  userIds: string[],
  tipo: string,
  onErro?: (erro: { message: string }) => void,
): Promise<string[]> {
  if (userIds.length === 0) return [];
  const chave = TIPO_PARA_PREFERENCIA[tipo];
  if (!chave) return userIds;

  const client = supabase as unknown as ClientMin;
  try {
    const { data, error } = await client
      .from("profiles")
      .select("id, notification_prefs")
      .in("id", userIds);
    if (error) {
      onErro?.(error);
      return userIds;
    }
    const porId = new Map<string, NotificationPrefs>(
      (data ?? []).map((r: PerfilRow) => [String(r.id), prefsDoPerfil(r.notification_prefs)] as const),
    );
    return userIds.filter((id) =>
      notificacaoPermitida(tipo, porId.get(id) ?? NOTIFICATION_PREFS_DEFAULT),
    );
  } catch (e) {
    onErro?.({ message: (e as Error).message });
    return userIds;
  }
}
