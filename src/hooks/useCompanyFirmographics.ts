import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { db, getActiveOrgId } from "@/integrations/supabase/withOrg";

export interface CompanyFirmographics {
  id: string;
  cnae_code: string | null;
  cnae_text: string | null;
  funding_stage: string | null;
  funding_total_usd: number | null;
  last_funding_at: string | null;
  headcount: number | null;
  headcount_growth_pct: number | null;
  parent_company: string | null;
  version: number | null;
}

const COLUNAS =
  "id, cnae_code, cnae_text, funding_stage, funding_total_usd, last_funding_at, headcount, headcount_growth_pct, parent_company, version";

/** Firmographics da empresa (gap D4) — funding, headcount, empresa-mae e CNAE. */
export function useCompanyFirmographics(companyId: string | null | undefined) {
  const orgId = getActiveOrgId();

  return useQuery<CompanyFirmographics | null>({
    queryKey: ["company-firmographics", companyId, orgId],
    enabled: !!companyId && !!orgId,
    queryFn: async () => {
      const { data, error } = await db
        .from("companies")
        .select(COLUNAS)
        .eq("id", companyId as string)
        .maybeSingle();
      if (error) throw error;
      return (data as unknown as CompanyFirmographics | null) ?? null;
    },
    staleTime: 30_000,
  });
}

export type FirmographicsPatch = Partial<
  Omit<CompanyFirmographics, "id" | "version">
>;

/**
 * Grava firmographics com o mesmo optimistic locking das outras edicoes de
 * `companies` (R29): exige `version` igual e incrementa. Retorna `false` quando
 * outra sessao gravou primeiro (update afetou 0 linhas).
 */
export function useSalvarFirmographics(companyId: string | null | undefined) {
  const queryClient = useQueryClient();

  return useMutation<boolean, Error, FirmographicsPatch>({
    mutationFn: async (patch) => {
      if (!companyId) throw new Error("Empresa nao selecionada");

      const { data: atual, error: erroLeitura } = await db
        .from("companies")
        .select("version")
        .eq("id", companyId)
        .maybeSingle();
      if (erroLeitura) throw erroLeitura;

      const version =
        (atual as unknown as { version: number | null } | null)?.version ??
        null;
      let q = db
        .from("companies")
        .update(
          version === null
            ? patch
            : ({ ...patch, version: version + 1 } as FirmographicsPatch),
        )
        .eq("id", companyId);
      if (version !== null) q = q.eq("version", version);

      const { data: gravado, error } = await q.select("id").maybeSingle();
      if (error) throw error;
      return !!gravado;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["company-firmographics", companyId],
      });
      queryClient.invalidateQueries({
        queryKey: ["company-details", companyId],
      });
      queryClient.invalidateQueries({ queryKey: ["companies-list"] });
    },
  });
}
