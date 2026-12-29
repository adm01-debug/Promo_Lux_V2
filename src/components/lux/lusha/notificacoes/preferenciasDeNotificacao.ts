import { useCallback, useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { db } from "@/integrations/supabase/withOrg";
import { toast } from "@/hooks/use-toast";

// ── Preferências de notificações (persistidas em localStorage) ──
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

export const carregarPreferenciasDeNotificacao = (): NotifPrefs => {
  try {
    const raw = typeof localStorage !== "undefined" ? localStorage.getItem(NOTIF_PREFS_KEY) : null;
    if (!raw) return DEFAULT_NOTIF_PREFS;
    const parsed = JSON.parse(raw) as Partial<NotifPrefs>;
    return { ...DEFAULT_NOTIF_PREFS, ...parsed };
  } catch { return DEFAULT_NOTIF_PREFS; }
};

/** Preferências de notificação, permissão do navegador e o aviso de fim de busca. */
export const useNotificacoesDeBusca = () => {
  const queryClient = useQueryClient();
  const [prefsOpen, setPrefsOpen] = useState(false);
  const [notifPrefs, setNotifPrefs] = useState<NotifPrefs>(carregarPreferenciasDeNotificacao);
  useEffect(() => {
    try { localStorage.setItem(NOTIF_PREFS_KEY, JSON.stringify(notifPrefs)); } catch { /* ignore */ }
  }, [notifPrefs]);

  const repeatTimersRef = useRef<Map<string, ReturnType<typeof setInterval>>>(new Map());
  const clearRepeatTimer = useCallback((key: string) => {
    const t = repeatTimersRef.current.get(key);
    if (t) { clearInterval(t); repeatTimersRef.current.delete(key); }
  }, []);
  useEffect(() => {
    const onFocus = () => {
      for (const [, t] of repeatTimersRef.current) clearInterval(t);
      repeatTimersRef.current.clear();
    };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", () => { if (!document.hidden) onFocus(); });
    return () => window.removeEventListener("focus", onFocus);
  }, []);

  // ── Notificações de buscas longas ──
  const [browserNotifPermission, setBrowserNotifPermission] = useState<NotificationPermission>(
    typeof Notification !== "undefined" ? Notification.permission : "denied",
  );
  const requestBrowserNotifPermission = useCallback(async () => {
    if (typeof Notification === "undefined") {
      toast({ title: "Notificações indisponíveis", description: "Seu navegador não suporta notificações.", variant: "destructive" });
      return;
    }
    try {
      const p = await Notification.requestPermission();
      setBrowserNotifPermission(p);
      if (p === "granted") {
        toast({ title: "Notificações ativadas", description: "Você será avisado quando buscas longas terminarem." });
      }
    } catch { /* ignore */ }
  }, []);

  const notifyLongSearch = useCallback(
    async (params: { domain: string; status: "done" | "failed" | "cancelled"; elapsedMs: number; total?: number; message?: string | null; historyId?: string | null }) => {
      const { domain: d, status, elapsedMs, total, message, historyId } = params;
      if (status === "failed" && !notifPrefs.notifyOnFailure) return;
      if (status === "cancelled" && !notifPrefs.notifyOnCancel) return;

      const isLong = elapsedMs >= notifPrefs.thresholdMs;
      const wasAway = typeof document !== "undefined" && document.hidden;
      const shouldNotify = notifPrefs.hiddenTabOnly ? wasAway : (isLong || wasAway);
      if (!shouldNotify) return;

      const seconds = (elapsedMs / 1000).toFixed(1);
      const title =
        status === "done" ? `Busca concluída — ${d}`
        : status === "failed" ? `Busca falhou — ${d}`
        : `Busca cancelada — ${d}`;
      const description =
        status === "done" ? `${total ?? 0} decisor(es) localizado(s) em ${seconds}s.`
        : status === "failed" ? `${message ?? "Erro desconhecido"} (após ${seconds}s).`
        : `Interrompida após ${seconds}s.`;

      // Deep-link direto para o histórico/resultado
      const deepLink = `/?view=lusha&tab=history${historyId ? `&historyId=${encodeURIComponent(historyId)}` : ""}`;

      const fireNative = () => {
        try {
          if (
            notifPrefs.nativeEnabled &&
            typeof Notification !== "undefined" &&
            Notification.permission === "granted"
          ) {
            const n = new Notification(title, {
              body: description,
              tag: `lusha-dm-${d}`,
              icon: "/favicon.ico",
              data: { deepLink },
            });
            n.onclick = () => {
              try {
                window.focus();
                n.close();
                // Notification.onclick roda fora da árvore React → dispara evento
                // que o app escuta para navegar via react-router (mantém SPA + cache).
                window.dispatchEvent(new CustomEvent("lux:deep-link", { detail: { url: deepLink } }));
              } catch {
                // Se o CustomEvent falhar por qualquer razão, faz hard-nav.
                window.location.assign(deepLink);
              }
            };
          }
        } catch { /* ignore */ }
      };
      fireNative();

      // Repetição até o usuário focar — chave por historyId (fallback: domínio)
      // para não sobrescrever timers de buscas concorrentes no mesmo domínio.
      const timerKey = historyId ?? `dom:${d}`;
      if (notifPrefs.repeatUntilFocus && document.hidden) {
        clearRepeatTimer(timerKey);
        const interval = Math.max(5_000, notifPrefs.repeatIntervalMs);
        const t = setInterval(() => {
          if (!document.hidden) { clearRepeatTimer(timerKey); return; }
          fireNative();
        }, interval);
        repeatTimersRef.current.set(timerKey, t);
      }

      // Centro de notificações do app
      if (notifPrefs.inAppEnabled) {
        try {
          const { data: userRes } = await supabase.auth.getUser();
          const uid = userRes?.user?.id;
          if (!uid) return;
          const { error: insertErr } = await db.from("notifications").insert({
            user_id: uid,
            title,
            message: description,
            type: status === "failed" ? "system" : "enrichment",
            metadata: {
              source: "lusha_dm",
              domain: d,
              status,
              elapsed_ms: elapsedMs,
              total: total ?? 0,
              deep_link: deepLink,
              history_id: historyId ?? null,
            } as unknown as never,
          });
          if (insertErr) {
            // Loga em dev para diagnosticar RLS / schema drift silenciosos
            if (import.meta.env.DEV) {
              console.warn("[oraculo] falha ao gravar notificação:", insertErr.message);
            }
          } else {
            queryClient.invalidateQueries({ queryKey: ["notifications"] });
            queryClient.invalidateQueries({ queryKey: ["notifications-count"] });
          }
        } catch (e) {
          if (import.meta.env.DEV) {
            console.warn("[oraculo] exceção ao gravar notificação:", (e as Error).message);
          }
        }
      }
    },
    [queryClient, notifPrefs, clearRepeatTimer],
  );

  return {
    notifPrefs,
    setNotifPrefs,
    prefsOpen,
    setPrefsOpen,
    browserNotifPermission,
    requestBrowserNotifPermission,
    notifyLongSearch,
  };
};
