import { useQuery } from "@tanstack/react-query";
import { db } from "@/integrations/supabase/withOrg";
import { useActiveOrganization } from "@/hooks/useOrganizations";

/**
 * useVirtualCompanies
 * Fornece uma lista de empresas preparada para virtualização.
 */
export function useVirtualCompanies(limit = 1000) {
  const { activeOrgId } = useActiveOrganization();
  return useQuery({
    queryKey: ["companies-virtual", limit, activeOrgId],
    enabled: !!activeOrgId,
    queryFn: async () => {
      // In a real 10/10 app, we'd use pagination or infinite query,
      // but for "large lists" with virtualization, 1000 is a good stress test.
      // Etapa 237: só as colunas que `CompanyTable` desenha. `select("*")`
      // trazia `raw_data`, `open_hours` e `popular_times` (blocos JSON do
      // provedor, dezenas de kB por empresa) em até 1.000 linhas.
      const { data, error } = await db
        .from("companies")
        .select(
          "id, name, cnpj, sector, location, ipc_score, source, website, enriched, rating, review_count, thumbnail_url",
        )
        .order("created_at", { ascending: false })
        .limit(limit);
        
      if (error) throw error;
      return data || [];
    },
    staleTime: 30000,
    gcTime: 1000 * 60 * 10, // Keep in cache for 10 mins
  });
}
