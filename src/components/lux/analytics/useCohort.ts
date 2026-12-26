import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useActiveOrganization } from "@/hooks/useOrganizations";
import { useDemo } from "@/contexts/demo-context";
import { montarCoortes, type EventoConversao, type LinhaDeCoorte } from "@/lib/cohort";

const MESES = 6;

// Coorte demo: dois meses de entrada e conversao decrescente, so para a tela
// nao ficar vazia no modo demonstracao.
const demo = (evento: EventoConversao, origem: string | null): LinhaDeCoorte[] => {
  const agora = new Date();
  const mes = (offset: number) => {
    const d = new Date(Date.UTC(agora.getUTCFullYear(), agora.getUTCMonth() - offset, 15));
    return d.toISOString();
  };
  const fontes = ["Google Maps", "LinkedIn", "Indicação", "Site"];
  const empresas = Array.from({ length: 48 }, (_, i) => ({
    id: `demo-${i}`,
    created_at: mes(i % 3 === 0 ? 2 : i % 2 === 0 ? 1 : 0),
    source: fontes[i % fontes.length],
  }));
  const eventos = empresas.flatMap((e, i) => {
    const entrada = new Date(e.created_at);
    // Ganho acontece mais tarde que a abertura: converte em M1/M2.
    const quantos = evento === "ganho" ? (i % 5 === 0 ? 1 : 0) : i % 4 === 0 ? 2 : i % 3 === 0 ? 1 : 0;
    const salto = evento === "ganho" ? 1 : 0;
    return Array.from({ length: quantos }, (_, k) => ({
      company_id: e.id,
      created_at: new Date(Date.UTC(entrada.getUTCFullYear(), entrada.getUTCMonth() + k + salto, 20)).toISOString(),
    }));
  });
  return montarCoortes(empresas, eventos, MESES, origem);
};

/** E104: coortes de entrada por evento (aberto/ganho) e origem da empresa. */
export function useCohort(evento: EventoConversao = "aberto", origem: string | null = null) {
  const { isDemoMode } = useDemo();
  const { activeOrgId } = useActiveOrganization();
  return useQuery({
    queryKey: ["cohort", evento, origem, isDemoMode, activeOrgId],
    queryFn: async (): Promise<LinhaDeCoorte[]> => {
      if (isDemoMode) return demo(evento, origem);

      let empresasQuery = supabase
        .from("companies")
        .select("id, created_at, source")
        .eq("organization_id", activeOrgId!)
        .is("deleted_at", null);
      if (origem) empresasQuery = empresasQuery.eq("source", origem);

      const empresasRes = await empresasQuery.limit(20000);
      if (empresasRes.error) throw empresasRes.error;

      // Negócio ganho: `closed_at` preenchido numa etapa `won`.
      const eventosQuery =
        evento === "ganho"
          ? supabase
              .from("deals")
              .select("company_id, closed_at, deal_stages!inner(type)")
              .eq("organization_id", activeOrgId!)
              .eq("deal_stages.type", "won")
              .not("closed_at", "is", null)
              .is("deleted_at", null)
          : supabase
              .from("deals")
              .select("company_id, created_at")
              .eq("organization_id", activeOrgId!)
              .is("deleted_at", null);

      const eventosRes = await eventosQuery.limit(20000);
      if (eventosRes.error) throw eventosRes.error;

      const eventos = (eventosRes.data ?? []).map((d: Record<string, unknown>) => ({
        company_id: (d.company_id as string | null) ?? null,
        created_at: ((evento === "ganho" ? d.closed_at : d.created_at) as string | null) ?? "",
      }));

      return montarCoortes(
        (empresasRes.data ?? []) as { id: string; created_at: string; source: string | null }[],
        eventos,
        MESES,
        origem,
      );
    },
    enabled: isDemoMode || !!activeOrgId,
    staleTime: 60_000,
  });
}

/** E104: origens disponíveis para o filtro, a partir das empresas da organização. */
export function useOrigensDeEmpresa() {
  const { isDemoMode } = useDemo();
  const { activeOrgId } = useActiveOrganization();
  return useQuery({
    queryKey: ["cohort-origens", isDemoMode, activeOrgId],
    queryFn: async (): Promise<string[]> => {
      if (isDemoMode) return ["Google Maps", "LinkedIn", "Indicação", "Site"];
      const { data, error } = await supabase
        .from("companies")
        .select("source")
        .eq("organization_id", activeOrgId!)
        .is("deleted_at", null)
        .not("source", "is", null)
        .limit(20000);
      if (error) throw error;
      return [...new Set((data ?? []).map((d) => d.source).filter((s): s is string => !!s))].sort();
    },
    enabled: isDemoMode || !!activeOrgId,
    staleTime: 300_000,
  });
}
