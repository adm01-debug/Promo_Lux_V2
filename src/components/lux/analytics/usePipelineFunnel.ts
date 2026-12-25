import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useDemo } from "@/contexts/demo-context";
import { useActiveOrganization } from "@/contexts/active-org-context";
import { montarFunilDeEstagios, type EtapaParaFunil, type NegocioParaFunil } from "@/lib/pipeline-funnel";

/**
 * Funil construído a partir das etapas de negócio configuradas pela
 * organização (`deal_stages` + `deals`). O RLS de `deals` já limita a leitura
 * aos membros; a query segue a organização ativa pelo padrão do client.
 */
export function usePipelineFunnel() {
  const { isDemoMode } = useDemo();
  const { activeOrgId } = useActiveOrganization();
  return useQuery({
    queryKey: ["pipeline-funnel", isDemoMode, activeOrgId],
    queryFn: async () => {
      if (isDemoMode) {
        const etapas: EtapaParaFunil[] = [
          { id: "d1", name: "Lead", position: 0, color: "hsl(var(--info))", probability: 10 },
          { id: "d2", name: "Qualificado", position: 1, color: "hsl(var(--categoria-2))", probability: 30 },
          { id: "d3", name: "Proposta", position: 2, color: "hsl(var(--primary))", probability: 55 },
          { id: "d4", name: "Negociação", position: 3, color: "hsl(var(--success))", probability: 80 },
          { id: "d5", name: "Ganho", position: 4, color: "hsl(var(--success-text))", probability: 100, type: "won" },
        ];
        const negocios: NegocioParaFunil[] = [
          ...Array.from({ length: 24 }, () => ({ stage_id: "d1", value: 1800 })),
          ...Array.from({ length: 15 }, () => ({ stage_id: "d2", value: 2600 })),
          ...Array.from({ length: 9 }, () => ({ stage_id: "d3", value: 4200 })),
          ...Array.from({ length: 5 }, () => ({ stage_id: "d4", value: 6100 })),
          ...Array.from({ length: 3 }, () => ({ stage_id: "d5", value: 7800 })),
        ];
        return montarFunilDeEstagios(etapas, negocios);
      }

      // Filtrar pela organização ativa: o RLS libera todas as orgs do usuário e
      // misturar pipelines de orgs diferentes somaria etapas de outro negócio.
      if (!activeOrgId) throw new Error("Organizacao ativa nao definida");
      const [etapasRes, dealsRes] = await Promise.all([
        supabase
          .from("deal_stages")
          .select("id, name, position, color, type, probability")
          .eq("organization_id", activeOrgId),
        supabase
          .from("deals")
          .select("stage_id, value")
          .eq("organization_id", activeOrgId)
          .is("deleted_at", null)
          .limit(20000),
      ]);
      if (etapasRes.error) throw etapasRes.error;
      if (dealsRes.error) throw dealsRes.error;
      return montarFunilDeEstagios(
        (etapasRes.data ?? []) as EtapaParaFunil[],
        (dealsRes.data ?? []) as NegocioParaFunil[],
      );
    },
    staleTime: 60_000,
  });
}
