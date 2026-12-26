/** Preferências de notificação das buscas da Lusha — persistidas em localStorage. */

export type NotifPrefs = {
  nativeEnabled: boolean;      // notificação nativa do navegador
  inAppEnabled: boolean;       // grava no centro de notificações do app
  hiddenTabOnly: boolean;      // só notifica se a aba estiver oculta
  notifyOnFailure: boolean;    // notificar em falhas
  notifyOnCancel: boolean;     // notificar em cancelamentos
  thresholdMs: number;         // duração mínima para considerar "longa"
  repeatUntilFocus: boolean;   // renotifica a cada N segundos até o usuário focar
  repeatIntervalMs: number;    // intervalo do repeat
};

export const NOTIF_PREFS_KEY = "lusha-dm:notif-prefs:v1";

export const DEFAULT_NOTIF_PREFS: NotifPrefs = {
  nativeEnabled: true,
  inAppEnabled: true,
  hiddenTabOnly: false,
  notifyOnFailure: true,
  notifyOnCancel: false,
  thresholdMs: 15_000,
  repeatUntilFocus: false,
  repeatIntervalMs: 30_000,
};

export function lerNotifPrefs(): NotifPrefs {
  try {
    const raw = typeof localStorage !== "undefined" ? localStorage.getItem(NOTIF_PREFS_KEY) : null;
    if (!raw) return DEFAULT_NOTIF_PREFS;
    const parsed = JSON.parse(raw) as Partial<NotifPrefs>;
    return { ...DEFAULT_NOTIF_PREFS, ...parsed };
  } catch { return DEFAULT_NOTIF_PREFS; }
}

export function gravarNotifPrefs(prefs: NotifPrefs): void {
  try { localStorage.setItem(NOTIF_PREFS_KEY, JSON.stringify(prefs)); } catch { /* sem storage */ }
}
