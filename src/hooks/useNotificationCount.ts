import { useEffect } from "react";
import { useDemo } from "@/contexts/demo-context";
import { DEMO_NOTIFICATIONS } from "@/lib/demoData";
import { db } from "@/integrations/supabase/withOrg";
import { supabase } from "@/integrations/supabase/client";
import { useActiveOrganization } from "@/hooks/useOrganizations";
import { useAuth } from "@/contexts/auth-context";
import { useQuery, useQueryClient } from "@tanstack/react-query";

/**
 * Unread notifications count (real or demo mode).
 * Atualiza na hora quando uma notificação chega pelo canal privado do usuário
 * (o mesmo que o sino assina) e mantém o polling de 30s como rede de segurança.
 */
export const useNotificationCount = () => {
  const { isDemoMode } = useDemo();
  const { activeOrgId } = useActiveOrganization();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const userId = user?.id;

  useEffect(() => {
    // Sem login (ex.: telas de navegação que renderizam o Header sem sessão) não
    // há canal privado: evita assinar `private:undefined:...`.
    if (isDemoMode || !userId) return;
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
  }, [isDemoMode, queryClient, userId]);

  const { data } = useQuery({
    queryKey: ["notifications-count", isDemoMode, activeOrgId],
    enabled: isDemoMode || !!activeOrgId,
    queryFn: isDemoMode
      ? () => DEMO_NOTIFICATIONS.filter((n) => !n.read).length
      : async () => {
          // Evita count=exact (scan completo). Badge exibe "99+" acima do teto,
          // então basta contar até MAX_UNREAD + 1 via limit — index-only scan.
          const MAX_UNREAD = 99;
          const { data, error } = await db
            .from("notifications")
            .select("id")
            .eq("read", false)
            .limit(MAX_UNREAD + 1);
          if (error) throw error;
          return data?.length ?? 0;
        },
    refetchInterval: 30_000,
  });
  return data ?? 0;
};
