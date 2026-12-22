import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { parseAdminMfaPolicy, type AdminMfaPolicy } from "@/lib/mfa-policy";

export const CHAVE_MFA_DA_PLATAFORMA = "politica-mfa-plataforma";

/**
 * Política global de segundo fator para administradores da plataforma
 * (feature flag `require_admin_mfa`).
 *
 * A leitura é a mesma RPC que o AuthContext usa para decidir o bloqueio
 * (`admin_mfa_policy`); a escrita é `set_require_admin_mfa_flag`, que já existia
 * no banco sem nenhuma tela — ligar e desligar a política só dava por SQL.
 * Quem recusa é o banco: a RPC de escrita exige
 * `has_role(auth.uid(), 'admin')`.
 */
export function usePoliticaMfaDaPlataforma() {
  const queryClient = useQueryClient();

  const politica = useQuery<AdminMfaPolicy>({
    queryKey: [CHAVE_MFA_DA_PLATAFORMA],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("admin_mfa_policy");
      if (error) throw error;
      return parseAdminMfaPolicy(data);
    },
    staleTime: 60_000,
    retry: false,
  });

  const salvar = useMutation({
    mutationFn: async (ligada: boolean) => {
      const { error } = await supabase.rpc("set_require_admin_mfa_flag", {
        _enabled: ligada,
      });
      if (error) throw error;
      return ligada;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: [CHAVE_MFA_DA_PLATAFORMA],
      });
      void queryClient.invalidateQueries({ queryKey: ["admin-mfa-policy"] });
    },
  });

  return { politica, salvar };
}
