import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { db } from "@/integrations/supabase/withOrg";
import { useActiveOrganization } from "@/contexts/active-org-context";
import { toast } from "@/hooks/use-toast";
import type { CurrencyTotal } from "@/lib/money";
import { exigirLinhaGravada } from "@/lib/write-guard";

export type GoalPeriod = "month" | "quarter" | "year";
export type GoalMetric = "won_value" | "won_deals" | "activities" | "new_companies";

export interface GoalProgress {
  goal_id: string;
  organization_id: string;
  owner_id: string | null;
  owner_name: string | null;
  period: GoalPeriod;
  period_start: string;
  metric: GoalMetric;
  target: number;
  achieved: number;
  pct: number;
  /** Quebra da receita ganha por moeda (metric `won_value`); vazio nas demais. */
  achieved_by_currency?: CurrencyTotal[] | null;
}

export const METRIC_LABEL: Record<GoalMetric, string> = {
  won_value: "Receita ganha",
  won_deals: "Negócios ganhos",
  activities: "Atividades",
  new_companies: "Novas empresas",
};

export const PERIOD_LABEL: Record<GoalPeriod, string> = {
  month: "Mensal",
  quarter: "Trimestral",
  year: "Anual",
};

export const METRICS: GoalMetric[] = ["won_value", "won_deals", "activities", "new_companies"];
export const PERIODS: GoalPeriod[] = ["month", "quarter", "year"];

export const startOfCurrentPeriod = (period: GoalPeriod): string => {
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = now.getUTCMonth();
  if (period === "year") return new Date(Date.UTC(y, 0, 1)).toISOString().slice(0, 10);
  if (period === "quarter") return new Date(Date.UTC(y, Math.floor(m / 3) * 3, 1)).toISOString().slice(0, 10);
  return new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 10);
};

export function useSalesGoals(period?: GoalPeriod) {
  const { activeOrgId } = useActiveOrganization();
  return useQuery({
    queryKey: ["sales-goals", activeOrgId, period ?? "all"],
    enabled: !!activeOrgId,
    queryFn: async () => {
      let q = supabase
        .from("sales_goals_detailed")
        .select("*")
        .eq("organization_id", activeOrgId!)
        .order("period_start", { ascending: false });
      if (period) q = q.eq("period", period);
      const { data, error } = await q;
      if (error) throw error;
      return (data ?? []) as GoalProgress[];
    },
  });
}

/**
 * Traduz a falha do banco ao criar uma meta (A-118). Antes do fix, a tela
 * mostrava o erro cru do Postgres ("null value in column user_id...", "new row
 * violates row-level security policy") e ninguém sabia o que fazer.
 */
export function motivoDeFalhaAoCriarMeta(mensagem: string): string {
  if (mensagem.includes("sales_goals_unique_scope")) {
    return "Já existe uma meta com esse dono, período e métrica.";
  }
  if (/row-level security|permission denied/i.test(mensagem)) {
    return "Seu perfil não pode criar metas. Peça a um administrador da empresa.";
  }
  if (/null value in column "user_id"/i.test(mensagem)) {
    return "Sessão expirada: entre de novo para criar a meta.";
  }
  return mensagem;
}

export function useCreateGoal() {
  const qc = useQueryClient();
  const { activeOrgId } = useActiveOrganization();
  return useMutation({
    mutationFn: async (input: {
      owner_id: string | null;
      period: GoalPeriod;
      period_start: string;
      metric: GoalMetric;
      target: number;
    }) => {
      const { data, error } = await supabase
        .from("sales_goals")
        .insert({ ...input, organization_id: activeOrgId! })
        .select("id")
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["sales-goals"] });
      toast({ title: "Meta criada" });
    },
    onError: (e: Error) =>
      toast({
        title: "Erro ao criar meta",
        description: motivoDeFalhaAoCriarMeta(e.message),
        variant: "destructive",
      }),
  });
}

export function useUpdateGoal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, target }: { id: string; target: number }) => {
      const { data, error } = await db.from("sales_goals").update({ target }).eq("id", id).select("id");
      if (error) throw error;
      exigirLinhaGravada(data, "Só administradores podem editar metas.");
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["sales-goals"] });
      toast({ title: "Meta atualizada" });
    },
    onError: (e: Error) => toast({ title: "Erro ao atualizar", description: e.message, variant: "destructive" }),
  });
}

export function useDeleteGoal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { data, error } = await db.from("sales_goals").delete().eq("id", id).select("id");
      if (error) throw error;
      exigirLinhaGravada(data, "Só administradores podem remover metas.");
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["sales-goals"] });
      toast({ title: "Meta removida" });
    },
    onError: (e: Error) => toast({ title: "Erro ao remover", description: e.message, variant: "destructive" }),
  });
}