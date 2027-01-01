import { useEffect } from "react";
import { useDemo } from "@/contexts/demo-context";
import { DEMO_NOTIFICATIONS } from "@/lib/demoData";
import { db } from "@/integrations/supabase/withOrg";
import { supabase } from "@/integrations/supabase/client";
import { useActiveOrganization } from "@/hooks/useOrganizations";
import { useAuth } from "@/contexts/auth-context";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { avisarNoConsole } from "@/lib/consoleDeErro";

/**
 * Unread notifications count (real or demo mode).
 * Atualiza na hora quando uma notificação chega pelo canal privado do usuário
 * (o mesmo que o sino assina) e mantém o polling de 30s como rede de segurança.
 */
export const useNotificationCount = (erroDeContagem?: (indisponivel: boolean) => void) => {
  const { isDemoMode } = useDemo();
  const { activeOrgId } = useActiveOrganization();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const userId = user?.id;

  useEffect(() => {
    // Sem login (ex.: telas de navegação que renderizam o Header sem sessão) não
    // há canal privado: evita assinar `private:undefined:...`.
    if (isDemoMode || !userId) return;
    // E393: o canal é público à fábrica; um React.StrictMode/remontagem reusa o
    // tópico e o realtime-js lança "cannot add postgres_changes callbacks ...
    // after subscribe()", derrubando a tela inteira no ErrorBoundary.
    // O aviso fica no console, nunca como exceção.
    try {
      const channel = supabase
        .channel(`private:${userId}:notifications:count`, { config: { private: true } })
        .on(
          "postgres_changes",
          { event: "*", schema: "public", table: "notifications", filter: `user_id=eq.${userId}` },
          () => {
            queryClient.invalidateQueries({ queryKey: ["notifications-count"] });
          },
        )
        .subscribe();
      return () => {
        supabase.removeChannel(channel);
      };
    } catch (err) {
      avisarNoConsole("realtime", "[useNotificationCount] canal de notificações indisponível:", err);
      return undefined;
    }
  }, [isDemoMode, queryClient, userId]);

  const { data, isError } = useQuery({
    queryKey: ["notifications-count", isDemoMode, activeOrgId],
    enabled: isDemoMode || !!activeOrgId,
    queryFn: isDemoMode
      ? () => DEMO_NOTIFICATIONS.filter((n) => !n.read).length
      : async () => {
          // Contagem exata: `limit(100)` travava em 100 com 193 não lidas e o
          // sino lia "100 não lidas" para sempre. `head: true` só traz o número.
          const { count, error } = await db
            .from("notifications")
            .select("id", { count: "exact", head: true })
            .eq("read", false);
          if (error) throw error;
          return count ?? 0;
        },
    refetchInterval: 30_000,
  });
  useEffect(() => {
    if (isError) erroDeContagem?.(true);
    else if (data !== undefined) erroDeContagem?.(false);
  }, [data, erroDeContagem, isError]);
  return data ?? 0;
};
