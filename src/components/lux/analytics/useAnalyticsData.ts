import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { db } from "@/integrations/supabase/withOrg";
import { COLORS } from "./analytics-constants";
import { useActiveOrganization } from "@/contexts/active-org-context";

/** Campos de campanha consumidos pelos gráficos de conversão/ROI. */
export interface AnalyticsCampaign {
  id: string;
  name: string;
  prospects: number;
  sent: number;
  opened: number;
  replied: number;
  meetings: number;
}
interface AnalyticsScrapeJob {
  status: string;
  results_count: number | null;
  source: string | null;
  created_at: string;
}
interface AnalyticsWorkflow {
  status: string;
  leads_processed: number | null;
  leads_qualified: number | null;
  success_rate: number | null;
}

/** Linhas devolvidas por company_analytics_summary(_org_id). */
interface CompanySummary {
  total_companies: number | string | null;
  enriched_companies: number | string | null;
  enriched_pct: number | string | null;
  avg_ipc: number | string | null;
  with_email: number | string | null;
  with_phone: number | string | null;
  with_website: number | string | null;
  top_sector: string | null;
}
interface CompanyIpcBucket { bucket: string; bucket_pos: number; total: number | string | null }
interface CompanySourceRow { source: string; total: number | string | null; enriched: number | string | null }
interface CompanySectorRow { sector: string; total: number | string | null; pct: number | string | null }
interface CompanyGrowthRow { month_start: string; new_companies: number | string | null; enriched_companies: number | string | null }

/** numeric do Postgres chega como string no PostgREST. */
const num = (v: unknown): number => (v == null ? 0 : Number(v));

export interface AnalyticsGrowthPoint {
  month: string;
  novas: number;
  enriquecidas: number;
}

export function useAnalyticsData() {
  const { activeOrgId } = useActiveOrganization();
  return useQuery({
    queryKey: ["analytics-data", activeOrgId],
    queryFn: async () => {
      // A-110: havia aqui um ramo de demonstração (e outros quatro abaixo) que
      // nunca rodava: `analytics` está em DEMO_UNSUPPORTED_VIEWS
      // (src/lib/demoViews.ts), então na demonstração a tela troca o conteúdo
      // pelo `DemoNotice` e este hook não chega a ser montado.
      // Agregação no servidor: sem isso o PostgREST trunca a resposta em
      // max_rows (1000) e os totais de uma org grande saem subestimados — H37.
      const org = activeOrgId;
      if (!org) throw new Error("Organizacao ativa nao definida");
      const [r1, r2, r3, r4] = await Promise.all([
        supabase.rpc("company_analytics_summary", { _org_id: org }),
        supabase.rpc("company_ipc_distribution", { _org_id: org }),
        supabase.rpc("company_source_distribution", { _org_id: org, _limit: 7 }),
        supabase.rpc("company_sector_distribution", { _org_id: org, _limit: 6 }),
      ]);
      if (r1.error) throw r1.error;
      if (r2.error) throw r2.error;
      if (r3.error) throw r3.error;
      if (r4.error) throw r4.error;

      const summary = ((r1.data ?? []) as CompanySummary[])[0];
      const ipc = (r2.data ?? []) as CompanyIpcBucket[];
      const sources = (r3.data ?? []) as CompanySourceRow[];
      const sectors = (r4.data ?? []) as CompanySectorRow[];

      const aggSummary: CompanySummary | null = summary ?? null;
      // Distribuição por nota — company_ipc_distribution()
      const scoreData = ipc.map((b) => ({ range: b.bucket, count: num(b.total) }));
      // Distribuição por fonte — company_source_distribution()
      const sourceData = sources.map((r) => ({
        name: r.source.length > 12 ? r.source.slice(0, 12) + "…" : r.source,
        empresas: num(r.total),
        enriquecidas: num(r.enriched),
      }));
      // Distribuição por setor — company_sector_distribution()
      const sectorData = sectors.map((r, i) => ({
        name: r.sector,
        value: Math.round(num(r.pct)),
        color: COLORS[i % COLORS.length],
      }));

      let aggGrowth: { month: string; novas: number; enriquecidas: number }[] = [];
      const growth = await supabase.rpc("company_growth_trend", { _org_id: org, _months: 6 });
      if (!growth.error) {
        aggGrowth = ((growth.data ?? []) as CompanyGrowthRow[]).map((g) => ({
          month: g.month_start,
          novas: num(g.new_companies),
          enriquecidas: num(g.enriched_companies),
        }));
      }

      const [r5, r6, r7] = await Promise.all([
        db.from("scrape_jobs").select("status, results_count, source, created_at"),
        db.from("workflows").select("status, leads_processed, leads_qualified, success_rate"),
        // Etapa 237: só os campos que `AnalyticsCampaign` usa. `select("*")`
        // trazia `sequence` (JSON com o corpo de cada e-mail da cadência).
        db.from("campaigns").select("id, name, prospects, sent, opened, replied, meetings").order("created_at", { ascending: false }),
      ]);
      const scrapeJobs = r5.data as AnalyticsScrapeJob[] | null;
      const workflows = r6.data as AnalyticsWorkflow[] | null;
      const campaigns = r7.data as unknown as AnalyticsCampaign[] | null;

      // Resumo — company_analytics_summary()
      const totalCompanies = num(aggSummary?.total_companies);
      const enrichedCount = num(aggSummary?.enriched_companies);
      const avgScore = Math.round(num(aggSummary?.avg_ipc));
      const totalJobs = scrapeJobs?.length ?? 0;
      const completedJobs = (scrapeJobs ?? []).filter((j) => j.status === "completed").length;
      const totalLeads = (workflows ?? []).reduce((a, w) => a + (w.leads_processed ?? 0), 0);

      // Conversion funnel
      const allCampaigns = campaigns ?? [];
      const totalProspects = allCampaigns.reduce((a, c) => a + (c.prospects || 0), 0);
      const totalSent = allCampaigns.reduce((a, c) => a + (c.sent || 0), 0);
      const totalOpened = allCampaigns.reduce((a, c) => a + (c.opened || 0), 0);
      const totalReplied = allCampaigns.reduce((a, c) => a + (c.replied || 0), 0);
      const totalMeetings = allCampaigns.reduce((a, c) => a + (c.meetings || 0), 0);

      const funnelData = [
        { name: "Prospects", value: totalProspects, fill: "hsl(var(--info))" },
        { name: "Enviados", value: totalSent, fill: "hsl(var(--primary))" },
        { name: "Abertos", value: totalOpened, fill: "hsl(var(--categoria-2))" },
        { name: "Respondidos", value: totalReplied, fill: "hsl(var(--success))" },
        { name: "Reuniões", value: totalMeetings, fill: "hsl(var(--categoria-5))" },
      ];

      // ROI per campaign
      const roiData = allCampaigns
        .filter((c) => c.sent > 0)
        .slice(0, 8)
        .map((c) => ({
          name: c.name.length > 18 ? c.name.slice(0, 18) + "…" : c.name,
          abertura: c.sent > 0 ? Math.round((c.opened / c.sent) * 100) : 0,
          resposta: c.sent > 0 ? Math.round((c.replied / c.sent) * 100) : 0,
          reunioes: c.meetings || 0,
          roi: c.prospects > 0 ? Math.round((c.meetings / c.prospects) * 100) : 0,
        }));

      return {
        sectorData, sourceData, scoreData,
        totalCompanies, enrichedCount, avgScore,
        totalJobs, completedJobs, totalLeads,
        funnelData, roiData, allCampaigns,
        totalProspects, totalSent, totalOpened, totalReplied, totalMeetings,
        growthData: aggGrowth,
      };
    },
    staleTime: 30_000,
  });
}
