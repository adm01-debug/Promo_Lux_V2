import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useActiveOrganization } from "@/contexts/active-org-context";
import type { CurrencyTotal } from "@/lib/money";
import { agregarPorMembro } from "@/lib/ranking";

export type LeaderboardMetric = "won_value" | "won_deals" | "activities" | "new_companies";

export interface LeaderboardRow {
  organization_id: string;
  user_id: string;
  full_name: string | null;
  month_start: string;
  won_deals: number;
  won_value: number;
  activities: number;
  new_companies: number;
  /** Receita ganha por moeda (ja acumulada nos meses pedidos). */
  won_value_by_currency?: CurrencyTotal[];
}

export const METRIC_LABEL: Record<LeaderboardMetric, string> = {
  won_value: "Receita ganha",
  won_deals: "Negócios ganhos",
  activities: "Atividades",
  new_companies: "Novas empresas",
};

export const METRICS: LeaderboardMetric[] = ["won_value", "won_deals", "activities", "new_companies"];

export function useLeaderboard(months = 1) {
  const { activeOrgId } = useActiveOrganization();
  return useQuery({
    queryKey: ["org-leaderboard", activeOrgId, months],
    enabled: !!activeOrgId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("org_leaderboard")
        .select("*")
        .eq("organization_id", activeOrgId!)
        .order("month_start", { ascending: false });
      if (error) throw error;
      // `won_value_by_currency` chega como Json do Postgres; `parseCurrencyTotals`
      // valida o formato em tempo de execução, então a conversão passa por unknown.
      const rows = (data ?? []) as unknown as LeaderboardRow[];

      return agregarPorMembro(rows, months);
    },
  });
}

export const rankBy = (rows: LeaderboardRow[], metric: LeaderboardMetric) =>
  [...rows].sort((a, b) => Number(b[metric]) - Number(a[metric]));