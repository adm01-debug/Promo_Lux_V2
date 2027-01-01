import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/contexts/auth-context";
import { db } from "@/integrations/supabase/withOrg";

/**
 * Diz se a pessoa tem conta de e-mail pronta para a automação usar. A regra é a
 * do `workflow-engine`: conta dela, ativa e sem pedir reconexão.
 */
export function useContaDeEnvio(habilitado: boolean) {
  const { user } = useAuth();
  return useQuery({
    // Sob "email-accounts" para atualizar quando uma conta é conectada.
    queryKey: ["email-accounts", user?.id, "envio"],
    enabled: habilitado && !!user,
    queryFn: async () => {
      const { data, error } = await db
        .from("email_accounts")
        .select("id")
        .eq("user_id", user!.id)
        .eq("active", true)
        .is("reconnect_required", false)
        .limit(1);
      if (error) throw error;
      return (data ?? []).length > 0;
    },
  });
}
