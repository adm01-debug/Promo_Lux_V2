import { useQuery } from "@tanstack/react-query";
import { db, getActiveOrgId } from "@/integrations/supabase/withOrg";

export interface LifecycleTransition {
  id: string;
  from_stage: string | null;
  to_stage: string;
  reason: string | null;
  created_at: string;
}

export interface CompanyLifecycle {
  stage: string | null;
  changedAt: string | null;
  /** Transições gravadas pelo gatilho, da mais recente para a mais antiga. */
  transitions: LifecycleTransition[];
}

/**
 * Item 29 — o estágio é derivado pelo banco (`calcular_ciclo_de_vida_empresa`) e
 * cada mudança deixa uma linha no histórico. Esta consulta só lê.
 */
export const useCompanyLifecycle = (companyId: string | null | undefined, enabled = true) =>
  useQuery<CompanyLifecycle>({
    queryKey: ["company-lifecycle", companyId, getActiveOrgId()],
    // Sem organização ativa (modo demonstração) o `withOrg` lançaria
    // MissingOrgContextError e derrubava a tela de Empresas no ErrorBoundary.
    enabled: enabled && !!companyId && !!getActiveOrgId(),
    staleTime: 30_000,
    queryFn: async () => {
      if (!getActiveOrgId()) return { stage: null, changedAt: null, transitions: [] };
      const [empresa, historico] = await Promise.all([
        db.from("companies").select("lifecycle_stage, lifecycle_changed_at").eq("id", companyId!).maybeSingle(),
        db
          .from("company_lifecycle_history")
          .select("id, from_stage, to_stage, reason, created_at")
          .eq("company_id", companyId!)
          .order("created_at", { ascending: false })
          .limit(50),
      ]);
      return {
        stage: (empresa.data?.lifecycle_stage as string | null) ?? null,
        changedAt: (empresa.data?.lifecycle_changed_at as string | null) ?? null,
        transitions: (historico.data ?? []) as LifecycleTransition[],
      };
    },
  });
