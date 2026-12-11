import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useActiveOrganization } from "@/contexts/active-org-context";
import { useDemo } from "@/contexts/demo-context";
import { DEMO_CAMPAIGNS, DEMO_COMPANIES_FULL, DEMO_WORKFLOWS } from "@/lib/demoData";
import type { View } from "@/hooks/useNavigationHistory";

/**
 * Um passo do checklist de primeiros passos. `chave` e o identificador estavel
 * usado no localStorage de cada usuario; `view` e o destino do clique.
 */
export interface PassoDoChecklist {
  chave: string;
  titulo: string;
  descricao: string;
  view: View;
  contagem: number;
  feito: boolean;
}

type TabelaContavel = "companies" | "deals" | "campaigns" | "workflows";

async function contar(
  tabela: TabelaContavel,
  orgId: string,
  somenteComCnpj = false,
): Promise<number> {
  let consulta = supabase
    .from(tabela)
    .select("id", { count: "exact", head: true })
    .eq("organization_id", orgId)
    .is("deleted_at", null);

  if (somenteComCnpj) consulta = consulta.not("cnpj", "is", null);

  const { count, error } = await consulta;
  if (error) throw error;
  return count ?? 0;
}

const DEFINICOES: Array<Omit<PassoDoChecklist, "contagem" | "feito">> = [
  {
    chave: "empresas",
    titulo: "Traga as primeiras empresas",
    descricao: "Importe uma planilha ou colete pelo Google Maps.",
    view: "companies",
  },
  {
    chave: "cnpj",
    titulo: "Enriqueça com o CNPJ",
    descricao: "O enriquecimento traz CNAE, porte e sócios.",
    view: "companies",
  },
  {
    chave: "negocios",
    titulo: "Abra o primeiro negócio",
    descricao: "Sem negócio não há funil, meta nem previsão.",
    view: "deals",
  },
  {
    chave: "campanhas",
    titulo: "Monte uma campanha",
    descricao: "Campanha com link rastreado mede a origem do lead.",
    view: "campaigns",
  },
  {
    chave: "automacao",
    titulo: "Automatize a coleta",
    descricao: "Um workflow coleta, enriquece e pontua sem você.",
    view: "workflows",
  },
];

function passosDeDemonstracao(): PassoDoChecklist[] {
  const contagens: Record<string, number> = {
    empresas: DEMO_COMPANIES_FULL.length,
    cnpj: DEMO_COMPANIES_FULL.filter((c) => c.enriched).length,
    negocios: DEMO_CAMPAIGNS.length > 0 ? 3 : 0,
    campanhas: DEMO_CAMPAIGNS.length,
    automacao: DEMO_WORKFLOWS.length,
  };
  return DEFINICOES.map((def) => {
    const contagem = contagens[def.chave] ?? 0;
    return { ...def, contagem, feito: contagem > 0 };
  });
}

/**
 * Progresso real do cliente: cada passo é medido por contagem na organização ativa,
 * não por flag que alguém precisa marcar na mão.
 */
export function useChecklistPrimeirosPassos() {
  const { activeOrgId } = useActiveOrganization();
  const { isDemoMode } = useDemo();

  return useQuery({
    queryKey: ["checklist-primeiros-passos", isDemoMode, activeOrgId],
    enabled: isDemoMode || Boolean(activeOrgId),
    staleTime: 60_000,
    queryFn: async (): Promise<PassoDoChecklist[]> => {
      if (isDemoMode) return passosDeDemonstracao();
      const orgId = activeOrgId as string;

      const [empresas, cnpj, negocios, campanhas, automacao] = await Promise.all([
        contar("companies", orgId),
        contar("companies", orgId, true),
        contar("deals", orgId),
        contar("campaigns", orgId),
        contar("workflows", orgId),
      ]);

      const contagens: Record<string, number> = { empresas, cnpj, negocios, campanhas, automacao };
      return DEFINICOES.map((def) => {
        const contagem = contagens[def.chave] ?? 0;
        return { ...def, contagem, feito: contagem > 0 };
      });
    },
  });
}
