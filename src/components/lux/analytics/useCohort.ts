import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useActiveOrganization } from "@/hooks/useOrganizations";
import { useDemo } from "@/contexts/demo-context";
import { montarCoortes, type LinhaDeCoorte } from "@/lib/cohort";

const MESES = 6;

// Coorte demo: dois meses de entrada e conversao decrescente, so para a tela
// nao ficar vazia no modo demonstracao.
const demo = (): LinhaDeCoorte[] => {
  const agora = new Date();
  const mes = (offset: number) => {
    const d = new Date(Date.UTC(agora.getUTCFullYear(), agora.getUTCMonth() - offset, 15));
    return d.toISOString();
  };
  const empresas = Array.from({ length: 48 }, (_, i) => ({
    id: `demo-${i}`,
    created_at: mes(i % 3 === 0 ? 2 : i % 2 === 0 ? 1 : 0),
  }));
  const eventos = empresas.flatMap((e, i) => {
    const entrada = new Date(e.created_at);
    const quantos = i % 4 === 0 ? 2 : i % 3 === 0 ? 1 : 0;
    return Array.from({ length: quantos }, (_, k) => ({
      company_id: e.id,
      created_at: new Date(Date.UTC(entrada.getUTCFullYear(), entrada.getUTCMonth() + k, 20)).toISOString(),
    }));
  });
  return montarCoortes(empresas, eventos, MESES);
};

export function useCohort() {
  const { isDemoMode } = useDemo();
  const { activeOrgId } = useActiveOrganization();
  return useQuery({
    queryKey: ["cohort", isDemoMode, activeOrgId],
    queryFn: async (): Promise<LinhaDeCoorte[]> => {
      if (isDemoMode) return demo();

      const [empresas, negocios] = await Promise.all([
        supabase
          .from("companies")
          .select("id, created_at")
          .eq("organization_id", activeOrgId!)
          .is("deleted_at", null),
        supabase
          .from("deals")
          .select("company_id, created_at")
          .eq("organization_id", activeOrgId!)
          .is("deleted_at", null),
      ]);
      if (empresas.error) throw empresas.error;
      if (negocios.error) throw negocios.error;

      return montarCoortes(empresas.data ?? [], negocios.data ?? [], MESES);
    },
    enabled: isDemoMode || !!activeOrgId,
    staleTime: 60_000,
  });
}
