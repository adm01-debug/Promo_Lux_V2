import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useActiveOrganization } from "@/contexts/active-org-context";
import { toast } from "@/hooks/use-toast";

/**
 * Teto mensal de crédito pago por organização (etapa 151, achado G18-2).
 *
 * Sem linha na tabela a organização não tem teto — é o estado padrão e o
 * comportamento de antes desta etapa. Quando o admin define um teto, as edge
 * functions pagas recusam a chamada que o ultrapassaria
 * (`supabase/functions/_shared/org-credit-budget.ts`).
 *
 * Leitura e escrita por RPC (`org_credit_budget_status` / `set_org_credit_budget`,
 * migration 20261202080000): a tabela só tem policy de SELECT para admin da
 * organização e a escrita passa por função SECURITY DEFINER, no padrão do
 * repositório para informação de custo.
 */
export interface OrgCreditBudget {
  configured: boolean;
  monthlyLimit: number | null;
  usedCredits: number;
  remainingCredits: number | null;
  exceeded: boolean;
  periodStart: string | null;
  updatedAt: string | null;
}

export const ORG_CREDIT_BUDGET_UNSET: OrgCreditBudget = {
  configured: false,
  monthlyLimit: null,
  usedCredits: 0,
  remainingCredits: null,
  exceeded: false,
  periodStart: null,
  updatedAt: null,
};

interface BudgetRow {
  configured?: boolean | null;
  monthly_credit_limit?: number | null;
  used_credits?: number | null;
  remaining_credits?: number | null;
  exceeded?: boolean | null;
  period_start?: string | null;
  updated_at?: string | null;
}

function toCount(value: unknown): number {
  const n = Number(value ?? 0);
  return Number.isFinite(n) && n > 0 ? Math.trunc(n) : 0;
}

function toNullableCount(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  const n = Number(value);
  return Number.isFinite(n) ? Math.trunc(n) : null;
}

/** A RPC devolve TABLE(...), ou seja, um array de uma linha. */
export function parseOrgCreditBudget(payload: unknown): OrgCreditBudget {
  const row = (Array.isArray(payload) ? payload[0] : payload) as BudgetRow | undefined;
  if (!row || typeof row !== "object") return ORG_CREDIT_BUDGET_UNSET;
  const configured = row.configured === true;
  return {
    configured,
    monthlyLimit: configured ? toNullableCount(row.monthly_credit_limit) : null,
    usedCredits: toCount(row.used_credits),
    remainingCredits: configured ? toNullableCount(row.remaining_credits) : null,
    exceeded: configured && row.exceeded === true,
    periodStart: row.period_start ?? null,
    updatedAt: row.updated_at ?? null,
  };
}

/** Percentual consumido do teto, limitado a 100. Sem teto devolve null. */
export function budgetUsagePercent(budget: OrgCreditBudget): number | null {
  if (!budget.configured || !budget.monthlyLimit || budget.monthlyLimit <= 0) return null;
  return Math.min(100, Math.round((budget.usedCredits / budget.monthlyLimit) * 100));
}

function asError(e: unknown): Error {
  if (e instanceof Error) return e;
  return new Error(typeof e === "string" ? e : "Erro desconhecido");
}

export function useOrgCreditBudget(provider = "lusha") {
  const { activeOrgId } = useActiveOrganization();
  const queryClient = useQueryClient();
  const queryKey = ["org-credit-budget", activeOrgId, provider];

  const budgetQuery = useQuery({
    queryKey,
    enabled: !!activeOrgId,
    queryFn: async (): Promise<OrgCreditBudget> => {
      const { data, error } = await supabase.rpc("org_credit_budget_status", {
        _org_id: activeOrgId!,
        _provider: provider,
      });
      if (error) throw error;
      return parseOrgCreditBudget(data);
    },
  });

  const saveBudget = useMutation({
    mutationFn: async (monthlyLimit: number | null): Promise<OrgCreditBudget> => {
      if (!activeOrgId) throw new Error("Organização não selecionada");
      const { data, error } = await supabase.rpc("set_org_credit_budget", {
        _org_id: activeOrgId,
        _monthly_credit_limit: monthlyLimit,
        _provider: provider,
      });
      if (error) throw error;
      return parseOrgCreditBudget(data);
    },
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey });
      toast({
        title: result.configured ? "Teto de crédito salvo" : "Teto de crédito removido",
        description: result.configured
          ? `Chamadas pagas são recusadas ao passar de ${result.monthlyLimit} crédito(s) no mês.`
          : "A organização volta a operar sem teto.",
      });
    },
    onError: (e) =>
      toast({
        title: "Falha ao salvar o teto",
        description: asError(e).message,
        variant: "destructive",
      }),
  });

  return {
    budget: budgetQuery.data ?? null,
    isLoading: budgetQuery.isLoading,
    isError: budgetQuery.isError,
    refetch: budgetQuery.refetch,
    saveBudget,
  };
}
