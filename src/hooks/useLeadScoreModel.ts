import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useActiveOrganization } from "@/contexts/active-org-context";
import { toast } from "@/lib/aviso";
import { useDemo } from "@/contexts/demo-context";
import { DEMO_LEAD_SCORE_MODEL } from "@/lib/demoDealModelo";

/** Nomes das features na mesma ordem usada por lead_score_features (SQL). */
export const FEATURE_LABEL: Record<string, string> = {
  cargo_decisor: "Cargo decisor (C-level, diretor, head)",
  cargo_gestor: "Cargo gestor (gerente, coordenador)",
  cargo_operacional: "Cargo operacional (analista, assistente)",
  tem_email: "E-mail cadastrado",
  tem_telefone: "Telefone cadastrado",
  tem_linkedin: "LinkedIn cadastrado",
  contato_30d: "Contato nos ultimos 30 dias",
  confianca: "Confianca do dado de origem",
  rede_ampla: "Mais de um contato na empresa",
};

export interface LeadScoreModel {
  id: string;
  organization_id: string;
  versao: string;
  treinado_em: string;
  amostra_n: number;
  positivos: number;
  negativos: number;
  acuracia: number | null;
  pesos: Record<string, number>;
  escala: { min?: number; max?: number } | null;
  limiar: number;
  ativo: boolean;
}

/** Modelo de lead score ativo da organizacao (null quando ainda nao treinado). */
export function useLeadScoreModel() {
  const { activeOrgId } = useActiveOrganization();
  const { isDemoMode } = useDemo();

  return useQuery({
    queryKey: ["lead_score_model", activeOrgId, isDemoMode],
    enabled: isDemoMode || !!activeOrgId,
    queryFn: async () => {
      // Demonstracao sem login: modelo de exemplo no mesmo formato da RPC.
      if (isDemoMode) return DEMO_LEAD_SCORE_MODEL;
      // RPC em vez de select: a tabela nasce nesta migration e o types.ts e gerado do banco.
      const { data, error } = await supabase.rpc("lead_score_modelo_ativo", { _org_id: activeOrgId! });
      if (error) throw error;
      // A RPC devolve um composite: sem modelo ativo ela nao traz null, e sim a linha
      // toda em branco ({"id": null, "pesos": null, ...}), que e truthy. Sem este
      // descarte, quem consome faz Object.entries(pesos) em null e derruba a tela.
      const modelo = data as LeadScoreModel | null;
      return modelo?.id ? modelo : null;
    },
  });
}

/** Treina (ou retreina) o modelo a partir dos deals ganhos e perdidos da org. */
export function useTrainLeadScoreModel() {
  const { activeOrgId } = useActiveOrganization();
  const { isDemoMode } = useDemo();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      // Sem organizacao gravada nao ha o que treinar: devolve o exemplo para a
      // demonstracao nao gravar nada nem derrubar o botao.
      if (isDemoMode) return DEMO_LEAD_SCORE_MODEL;
      if (!activeOrgId) throw new Error("Organizacao ativa nao definida");
      const { data, error } = await supabase.rpc("treinar_lead_score_modelo", { _org_id: activeOrgId });
      if (error) throw error;
      return (Array.isArray(data) ? data[0] : data) as LeadScoreModel;
    },
    onSuccess: (modelo) => {
      qc.invalidateQueries({ queryKey: ["lead_score_model"] });
      qc.invalidateQueries({ queryKey: ["lead_scores"] });
      toast.success(`Modelo ${modelo.versao} treinado: acuracia ${Math.round((modelo.acuracia ?? 0) * 100)}%`);
    },
    onError: (e: Error) => toast.error(`Falha ao treinar: ${e.message}`),
  });
}

export interface RefreshOrgScoresResult {
  leads_atualizados: number;
  deals_atualizados: number;
}

/** Recalcula lead scores e previsoes de todos os contatos e deals da org. */
export function useRefreshOrgScores() {
  const { activeOrgId } = useActiveOrganization();
  const { isDemoMode } = useDemo();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (): Promise<RefreshOrgScoresResult> => {
      if (isDemoMode) return { leads_atualizados: 8, deals_atualizados: 10 };
      if (!activeOrgId) throw new Error("Organizacao ativa nao definida");
      const { data, error } = await supabase.rpc("refresh_org_scores", { _org_id: activeOrgId });
      if (error) throw error;
      const row = (Array.isArray(data) ? data[0] : data) as RefreshOrgScoresResult | null;
      return row ?? { leads_atualizados: 0, deals_atualizados: 0 };
    },
    onSuccess: (r) => {
      qc.invalidateQueries({ queryKey: ["lead_scores"] });
      qc.invalidateQueries({ queryKey: ["lead_score_model"] });
      toast.success(`${r.leads_atualizados} contatos e ${r.deals_atualizados} deals recalculados`);
    },
    onError: (e: Error) => toast.error(`Falha ao recalcular: ${e.message}`),
  });
}