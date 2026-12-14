import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useActiveOrganization } from "@/contexts/active-org-context";
import {
  ORG_MFA_POLICY_OFF,
  hasVerifiedTotpFactor,
  orgMfaEnrollmentRequired,
  parseOrgMfaPolicy,
} from "@/lib/mfa-policy";

/**
 * H3 — a organização ativa exige segundo fator de todos os membros?
 *
 * Só consulta os fatores do usuário quando a organização de fato exige (evita
 * uma chamada a `listFactors` em cada carga de tela para quem não usa a
 * política). Qualquer erro de rede devolve "não exigido": trancar o cliente
 * fora por um soluço é pior do que uma sessão sem o segundo fator.
 */
export function useOrgMfaPolicy() {
  const { activeOrgId } = useActiveOrganization();

  return useQuery({
    queryKey: ["org-mfa-policy", activeOrgId],
    enabled: !!activeOrgId,
    staleTime: 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("org_mfa_policy", { p_org_id: activeOrgId as string });
      const policy = error ? ORG_MFA_POLICY_OFF : parseOrgMfaPolicy(data);
      if (!policy.enforced || !policy.isMember) {
        return { policy, enrollmentRequired: false };
      }
      const { data: factors, error: factorsError } = await supabase.auth.mfa.listFactors();
      return {
        policy,
        enrollmentRequired: orgMfaEnrollmentRequired({
          policy,
          hasVerifiedFactor: hasVerifiedTotpFactor(factorsError ? [] : factors?.all ?? []),
        }),
      };
    },
  });
}