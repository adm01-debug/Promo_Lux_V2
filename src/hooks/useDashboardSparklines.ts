import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useActiveOrganization } from "@/contexts/active-org-context";
import { useDemo } from "@/contexts/demo-context";

export interface SeriesDoPainel {
  /** Datas (YYYY-MM-DD) no fuso do negócio, da mais antiga para hoje. */
  dias: string[];
  /** Empresas existentes ao fim de cada dia (lixeira já descontada). */
  companies: number[];
  /** Chaves de API + webhooks ao fim de cada dia. */
  integrations: number[];
}

export const CHAVE_SERIES_DO_PAINEL = "dashboard-sparklines";
export const DIAS_DA_SERIE = 7;

const numeros = (bruto: unknown): number[] =>
  Array.isArray(bruto) ? bruto.map((n) => Number(n) || 0) : [];

/**
 * A-088 — série real dos mini-gráficos do painel.
 *
 * Antes `StatsGrid` desenhava uma onda calculada do número atual
 * (`generateSparkData`, com `Math.sin`): a linha subia ou descia sem relação
 * nenhuma com o que aconteceu. A RPC `dashboard_sparklines` reconstrói a
 * contagem por dia do `created_at`/`deleted_at` dos próprios registros.
 *
 * Só existem duas séries porque só duas o banco responde sem chutar: empresas e
 * integrações. Receita em pipeline, taxa de conversão e fluxos ativos mudam de
 * valor/estado ao longo do tempo e não têm histórico gravado — esses cartões
 * ficam sem gráfico em vez de ganhar uma linha inventada.
 */
export function useDashboardSparklines() {
  const { activeOrgId } = useActiveOrganization();
  const { isDemoMode } = useDemo();

  const query = useQuery<SeriesDoPainel | null>({
    queryKey: [CHAVE_SERIES_DO_PAINEL, activeOrgId, DIAS_DA_SERIE],
    enabled: !!activeOrgId && !isDemoMode,
    staleTime: 5 * 60_000,
    retry: false,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("dashboard_sparklines", {
        p_org_id: activeOrgId!,
        p_dias: DIAS_DA_SERIE,
      });
      if (error) throw error;
      const bruto = (data ?? {}) as Record<string, unknown>;
      return {
        dias: Array.isArray(bruto.dias) ? bruto.dias.map(String) : [],
        companies: numeros(bruto.companies),
        integrations: numeros(bruto.integrations),
      };
    },
  });

  return {
    series: query.data ?? null,
    isLoading: query.isLoading,
    isError: query.isError,
  };
}
