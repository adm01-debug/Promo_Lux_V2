import { useState, useMemo, useEffect, useCallback } from "react";
import { useDemo } from "@/contexts/demo-context";
import { DEMO_NOTIFICATIONS } from "@/lib/demoData";
import { Bell, Radar, Zap, Building2, CheckCircle2, X, Trash2, Clock, AlarmClock } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { exigirLinhaGravada } from "@/lib/write-guard";
import { supabase } from "@/integrations/supabase/client";
import { db } from "@/integrations/supabase/withOrg";
import { navigateToPath } from "@/lib/deepLink";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/contexts/auth-context";
import { toast } from "@/hooks/use-toast";
import { useConfirm } from "@/hooks/confirm-context";
import { formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import type { Tables } from "@/integrations/supabase/types";

type NotificationType = "signal" | "scrape" | "enrichment" | "system" | "task_due";
type Notification = Tables<"notifications">;

const iconMap: Record<string, React.ReactNode> = {
  signal: <Radar className="h-4 w-4 text-primary" />,
  scrape: <Zap className="h-4 w-4 text-success" />,
  enrichment: <Building2 className="h-4 w-4 text-accent-foreground" />,
  system: <CheckCircle2 className="h-4 w-4 text-muted-foreground" />,
  task_due: <AlarmClock className="h-4 w-4 text-warning-text" />,
};

const typeLabels: Record<string, string> = {
  signal: "Sinal",
  scrape: "Raspagem",
  enrichment: "Enriquecimento",
  system: "Sistema",
  task_due: "Tarefa",
  automation: "Automação",
};

function timeAgo(dateStr: string) {
  try {
    return formatDistanceToNow(new Date(dateStr), { addSuffix: false, locale: ptBR });
  } catch {
    return "";
  }
}

interface NotificationsPanelProps {
  open: boolean;
  onClose: () => void;
}

const notificationsKey = (isDemoMode: boolean) => ["notifications", isDemoMode];

export const NotificationsPanel = ({ open, onClose }: NotificationsPanelProps) => {
  const { isDemoMode } = useDemo();
  const [activeTab, setActiveTab] = useState<"all" | NotificationType>("all");
  const queryClient = useQueryClient();
  const confirm = useConfirm();
  const { user } = useAuth();

  const { data: rawNotifications, isLoading } = useQuery({
    queryKey: notificationsKey(isDemoMode),
    queryFn: isDemoMode
      ? () => DEMO_NOTIFICATIONS as unknown as Notification[]
      : async () => {
          const { data, error } = await db
            .from("notifications")
            .select("*")
            .order("created_at", { ascending: false })
            .limit(50);
          if (error) throw error;
          return (data ?? []) as Notification[];
        },
  });

  // Ensure notifications is always an array (guards against cache pollution)
  const notifications = useMemo(
    () => (Array.isArray(rawNotifications) ? rawNotifications : []),
    [rawNotifications]
  );

  // Realtime subscription
  useEffect(() => {
    if (!user?.id) return;
    const channel = supabase
      .channel(`private:${user.id}:notifications`, { config: { private: true } })
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "notifications", filter: `user_id=eq.${user.id}` },
        (payload) => {
          queryClient.invalidateQueries({ queryKey: notificationsKey(isDemoMode) });
          queryClient.invalidateQueries({ queryKey: ["notifications-count"] });

          if (payload.eventType === "INSERT") {
            const n = payload.new as Notification;

            // Play subtle notification sound
            try {
              const audioCtx = new AudioContext();
              const osc = audioCtx.createOscillator();
              const gain = audioCtx.createGain();
              osc.connect(gain);
              gain.connect(audioCtx.destination);
              osc.frequency.setValueAtTime(880, audioCtx.currentTime);
              osc.frequency.exponentialRampToValueAtTime(440, audioCtx.currentTime + 0.15);
              gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
              gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.3);
              osc.start(audioCtx.currentTime);
              osc.stop(audioCtx.currentTime + 0.3);
            } catch { /* WebAudio indisponível/bloqueado: som é opcional */ }

            toast({
              title: `${typeLabels[n.type] ?? "Notificação"}: ${n.title}`,
              description: n.message,
            });
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient, user?.id, isDemoMode]);

  const unreadCount = useMemo(() => notifications.filter((n) => !n.read).length, [notifications]);

  const filtered = useMemo(() => {
    if (activeTab === "all") return notifications;
    return notifications.filter((n) => n.type === activeTab);
  }, [notifications, activeTab]);

  const invalidateAll = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: notificationsKey(isDemoMode) });
    queryClient.invalidateQueries({ queryKey: ["notifications-count"] });
  }, [queryClient, isDemoMode]);

  const markAllRead = useCallback(async () => {
    const unreadIds = notifications.filter((n) => !n.read).map((n) => n.id);
    if (unreadIds.length === 0) return;
    await db.from("notifications").update({ read: true }).in("id", unreadIds);
    invalidateAll();
  }, [notifications, invalidateAll]);

  const markRead = useCallback(
    async (id: string) => {
      await db.from("notifications").update({ read: true }).eq("id", id);
      invalidateAll();
    },
    [invalidateAll]
  );

  const dismiss = useCallback(
    async (id: string) => {
      try {
        const { data, error } = await db.from("notifications").delete().eq("id", id).select("id");
        if (error) throw error;
        exigirLinhaGravada(data, "Sem permissão para remover esta notificação.");
        invalidateAll();
      } catch (err) {
        toast({
          title: "Não foi possível remover a notificação",
          description: (err as Error).message,
          variant: "destructive",
        });
      }
    },
    [invalidateAll]
  );

  const clearAll = useCallback(async () => {
    const ok = await confirm({
      title: "Apagar todas as notificações?",
      description: "Esta ação remove permanentemente todas as notificações da organização. Não há como desfazer.",
      confirmLabel: "Apagar todas",
      cancelLabel: "Cancelar",
      variant: "destructive",
    });
    if (!ok) return;
    const { error } = await db.from("notifications").delete().neq("id", "00000000-0000-0000-0000-000000000000");
    if (error) {
      toast({ title: "Não foi possível apagar as notificações", description: error.message, variant: "destructive" });
      return;
    }
    invalidateAll();
  }, [invalidateAll, confirm]);

  return (
    <Sheet open={open} onOpenChange={(v) => !v && onClose()}>
      <SheetContent side="right" className="w-full sm:max-w-md p-0 flex flex-col border-border/50 bg-background/95 backdrop-blur-xl">
        <SheetHeader className="p-4 pb-3 pr-12 border-b border-border/30 shrink-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-primary" />
              <SheetTitle className="text-base">Notificações</SheetTitle>
              {unreadCount > 0 && (
                <Badge variant="secondary" className="bg-primary/20 text-primary text-[10px] px-1.5 py-0 h-5 whitespace-nowrap">
                  {unreadCount} nova{unreadCount > 1 ? "s" : ""}
                </Badge>
              )}
            </div>
            <div className="flex items-center gap-1">
              {unreadCount > 0 && (
                <Button variant="ghost" size="sm" className="text-[11px] h-7 text-primary" onClick={markAllRead}>
                  Marcar lidas
                </Button>
              )}
              {notifications.length > 0 && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-7 w-7 text-muted-foreground"
                  onClick={clearAll}
                  aria-label="Apagar todas as notificações"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </Button>
              )}
            </div>
          </div>
          <SheetDescription className="sr-only">Painel de notificações e atividades recentes</SheetDescription>
        </SheetHeader>

        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as typeof activeTab)} className="flex flex-col flex-1 min-h-0">
          <div className="px-4 pt-2 shrink-0">
            <TabsList className="w-full bg-secondary/30 h-8">
              <TabsTrigger value="all" className="text-[11px] h-6 flex-1">Todas</TabsTrigger>
              <TabsTrigger value="signal" className="text-[11px] h-6 flex-1">Sinais</TabsTrigger>
              <TabsTrigger value="task_due" className="text-[11px] h-6 flex-1">Tarefas</TabsTrigger>
              <TabsTrigger value="scrape" className="text-[11px] h-6 flex-1">Raspagem</TabsTrigger>
              <TabsTrigger value="system" className="text-[11px] h-6 flex-1">Sistema</TabsTrigger>
            </TabsList>
          </div>

          <ScrollArea className="flex-1 min-h-0">
            <TabsContent value={activeTab} className="mt-0 p-0">
              <AnimatePresence mode="popLayout">
                {isLoading ? (
                  <div className="p-12 text-center">
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                      className="h-6 w-6 border-2 border-primary/30 border-t-primary rounded-full mx-auto mb-3"
                    />
                    <p className="text-sm text-muted-foreground">Carregando...</p>
                  </div>
                ) : filtered.length === 0 ? (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.3 }}
                    className="p-12 text-center"
                  >
                    <motion.div
                      animate={{ scale: [1, 1.05, 1], rotate: [0, 3, -3, 0] }}
                      transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
                    >
                      <Bell className="h-8 w-8 text-muted-foreground mx-auto mb-3" />
                    </motion.div>
                    <p className="text-sm text-muted-foreground">Nenhuma notificação</p>
                    <p className="text-[11px] text-muted-foreground mt-1">Atividades do workspace aparecerão aqui</p>
                  </motion.div>
                ) : (
                  <div className="divide-y divide-border/20">
                    {filtered.map((n) => (
                      <motion.div
                        key={n.id}
                        layout
                        initial={{ opacity: 0, x: 20, scale: 0.95 }}
                        animate={{ opacity: 1, x: 0, scale: 1 }}
                        exit={{ opacity: 0, x: -20, height: 0, scale: 0.95 }}
                        transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                        onClick={() => {
                          if (!n.read) markRead(n.id);
                          const meta = (n.metadata ?? {}) as Record<string, unknown>;
                          const link = typeof meta.deep_link === "string" ? meta.deep_link : null;
                          if (link) {
                            onClose();
                            // Navega pelo bridge do SPA (`lux:deep-link`) — sem recarregar a página nem perder o cache.
                            window.setTimeout(() => navigateToPath(link), 50);
                          }
                        }}
                        className={cn(
                          "p-4 flex items-start gap-3 cursor-pointer transition-colors group",
                          "hover:bg-secondary/20",
                          !n.read && "bg-primary/5 border-l-2 border-l-primary"
                        )}
                      >
                        <div className="mt-0.5 flex-shrink-0 rounded-lg bg-secondary/40 p-2">
                          {iconMap[n.type] ?? iconMap.system}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <p
                              className={cn(
                                "text-xs font-medium truncate",
                                !n.read ? "text-foreground" : "text-muted-foreground"
                              )}
                            >
                              {n.title}
                            </p>
                            {!n.read && <div className="h-1.5 w-1.5 rounded-full bg-primary flex-shrink-0" />}
                          </div>
                          <p className="text-[11px] text-muted-foreground mt-1 line-clamp-2">{n.message}</p>
                          <div className="flex items-center gap-2 mt-1.5">
                            <Clock className="h-3 w-3 text-muted-foreground" />
                            <span className="text-[10px] text-muted-foreground">{timeAgo(n.created_at)}</span>
                            <Badge
                              variant="outline"
                              className="text-[9px] px-1 py-0 h-4 border-border/30 text-muted-foreground"
                            >
                              {typeLabels[n.type] ?? n.type}
                            </Badge>
                          </div>
                        </div>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            dismiss(n.id);
                          }}
                          aria-label={`Dispensar aviso: ${n.title}`}
                          title="Dispensar aviso"
                          className="text-muted-foreground hover:text-foreground flex-shrink-0 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 focus-visible:opacity-100 [@media(hover:none)]:opacity-100 transition-opacity rounded-sm"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </motion.div>
                    ))}
                  </div>
                )}
              </AnimatePresence>
            </TabsContent>
          </ScrollArea>
        </Tabs>
      </SheetContent>
    </Sheet>
  );
};
