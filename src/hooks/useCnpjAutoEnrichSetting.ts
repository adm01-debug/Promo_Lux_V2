import { useCallback } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useActiveOrganization } from "@/contexts/active-org-context";

interface EstadoDoEnriquecimento {
  enabled: boolean;
  can_manage: boolean;
}

export const CHAVE_CNPJ_AUTO_ENRICH = "org-cnpj-auto-enrich";

/**
 * A-114 — o enriquecimento automático via CNPJá é **chave da organização**, não
 * preferência de navegador. Antes disto o valor vivia no `localStorage` de quem
 * clicou e começava ligado: desligar no computador de uma pessoa não impedia o
 * colega (nem o celular dela) de continuar gastando crédito pago.
 *
 * Leitura por `org_cnpj_auto_enrich()` (qualquer membro) e escrita por
 * `set_org_cnpj_auto_enrich()` (só administrador da organização), ambas
 * `SECURITY DEFINER` — a tabela `organizations` não recebe UPDATE direto do
 * cliente.
 *
 * Enquanto a resposta não chega, `enabled` é `false`: na dúvida o produto não
 * gasta crédito.
 */
export function useCnpjAutoEnrichSetting() {
  const { activeOrgId } = useActiveOrganization();
  const queryClient = useQueryClient();

  const { data, isLoading, isError } = useQuery<EstadoDoEnriquecimento>({
    queryKey: [CHAVE_CNPJ_AUTO_ENRICH, activeOrgId],
    enabled: !!activeOrgId,
    staleTime: 60_000,
    queryFn: async () => {
      const { data: resposta, error } = await supabase.rpc(
        "org_cnpj_auto_enrich",
        {
          p_org_id: activeOrgId!,
        },
      );
      if (error) throw error;
      const bruto = (resposta ?? {}) as Partial<EstadoDoEnriquecimento>;
      return { enabled: !!bruto.enabled, can_manage: !!bruto.can_manage };
    },
  });

  const gravar = useMutation({
    mutationFn: async (proximo: boolean) => {
      if (!activeOrgId) throw new Error("Nenhuma organização ativa.");
      const { error } = await supabase.rpc("set_org_cnpj_auto_enrich", {
        p_org_id: activeOrgId,
        p_enabled: proximo,
      });
      if (error) throw error;
      return proximo;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: [CHAVE_CNPJ_AUTO_ENRICH],
      });
    },
  });

  const setEnabled = useCallback(
    (proximo: boolean) => gravar.mutateAsync(proximo),
    [gravar],
  );

  return {
    enabled: !!data?.enabled,
    canManage: !!data?.can_manage,
    isLoading,
    isError,
    isSaving: gravar.isPending,
    setEnabled,
  };
}
