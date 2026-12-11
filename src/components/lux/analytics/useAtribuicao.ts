import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { db } from "@/integrations/supabase/withOrg";
import { useDemo } from "@/contexts/demo-context";
import { useActiveOrganization } from "@/contexts/active-org-context";
import { calcularAtribuicao, type ModeloAtribuicao, type NegocioFechado, type ToqueDeCampanha } from "@/lib/attribution";

/**
 * Atribuicao de receita por campanha a partir do que ja existe no banco:
 * `campaign_recipients` (toques por empresa/campanha) e os negocios fechados
 * como ganhos (`deal_stages.type = 'won'`).
 */
export function useAtribuicao(modelo: ModeloAtribuicao) {
  const { isDemoMode } = useDemo();
  const { activeOrgId } = useActiveOrganization();

  return useQuery({
    queryKey: ["atribuicao-campanhas", modelo, isDemoMode, activeOrgId],
    queryFn: async () => {
      if (isDemoMode) {
        const toques: ToqueDeCampanha[] = [
          { companyId: "e1", campaignId: "k1", campanha: "Boas-vindas Q4", em: "2026-11-02T10:00:00Z" },
          { companyId: "e1", campaignId: "k2", campanha: "Case de sucesso", em: "2026-11-20T10:00:00Z" },
          { companyId: "e2", campaignId: "k2", campanha: "Case de sucesso", em: "2026-11-22T10:00:00Z" },
          { companyId: "e3", campaignId: "k1", campanha: "Boas-vindas Q4", em: "2026-11-05T10:00:00Z" },
        ];
        const negocios: NegocioFechado[] = [
          { id: "d1", companyId: "e1", valor: 12000, fechadoEm: "2026-11-30T00:00:00Z" },
          { id: "d2", companyId: "e2", valor: 8000, fechadoEm: "2026-12-01T00:00:00Z" },
          { id: "d3", companyId: "e9", valor: 5000, fechadoEm: "2026-11-28T00:00:00Z" },
        ];
        return calcularAtribuicao(toques, negocios, modelo);
      }

      if (!activeOrgId) throw new Error("Organizacao ativa nao definida");

      const etapasRes = await supabase
        .from("deal_stages")
        .select("id")
        .eq("organization_id", activeOrgId)
        .eq("type", "won");
      if (etapasRes.error) throw etapasRes.error;
      const ganhas = (etapasRes.data ?? []).map((e) => e.id);

      const [dealsRes, recipientesRes, campanhasRes] = await Promise.all([
        ganhas.length
          ? supabase
              .from("deals")
              .select("id, company_id, value, closed_at")
              .eq("organization_id", activeOrgId)
              .in("stage_id", ganhas)
              .not("closed_at", "is", null)
              .is("deleted_at", null)
              .limit(20000)
          : Promise.resolve({ data: [] as { id: string; company_id: string | null; value: number | null; closed_at: string | null }[], error: null }),
        supabase
          .from("campaign_recipients")
          .select("campaign_id, company_id, sent_at, first_opened_at, first_clicked_at, replied_at")
          .eq("organization_id", activeOrgId)
          .limit(20000),
        db.from("campaigns").select("id, name").limit(1000),
      ]);
      if (dealsRes.error) throw dealsRes.error;
      if (recipientesRes.error) throw recipientesRes.error;
      if (campanhasRes.error) throw campanhasRes.error;

      const nomeDaCampanha = new Map<string, string>();
      for (const c of campanhasRes.data ?? []) nomeDaCampanha.set(c.id, c.name);

      const toques: ToqueDeCampanha[] = [];
      for (const r of recipientesRes.data ?? []) {
        if (!r.company_id || !r.campaign_id) continue;
        const em = r.replied_at ?? r.first_clicked_at ?? r.first_opened_at ?? r.sent_at;
        if (!em) continue;
        toques.push({
          companyId: r.company_id,
          campaignId: r.campaign_id,
          campanha: nomeDaCampanha.get(r.campaign_id) ?? "Campanha removida",
          em,
        });
      }

      const negocios: NegocioFechado[] = [];
      for (const d of dealsRes.data ?? []) {
        if (!d.company_id || !d.closed_at) continue;
        negocios.push({ id: d.id, companyId: d.company_id, valor: Number(d.value ?? 0), fechadoEm: d.closed_at });
      }

      return calcularAtribuicao(toques, negocios, modelo);
    },
    staleTime: 60_000,
  });
}