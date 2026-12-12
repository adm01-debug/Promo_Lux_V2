import { useQuery } from "@tanstack/react-query";
import { db } from "@/integrations/supabase/withOrg";
import { useDemo } from "@/contexts/demo-context";
import { useActiveOrganization } from "@/contexts/active-org-context";
import { DEMO_PERFORMANCE } from "@/lib/demoData";
import { isQualifiedScore } from "@/components/lux/company-filters-utils";

interface DayPerformance {
  day: string;
  raspadas: number;
  qualificadas: number;
}

const DAY_LABELS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

export function useWeeklyPerformance() {
  const { isDemoMode } = useDemo();
  const { activeOrgId } = useActiveOrganization();

  return useQuery({
    queryKey: ["weekly-performance", isDemoMode, activeOrgId],
    // Item 016: `db` e fail-closed sem organizacao ativa; sem `enabled` a query
    // disparava antes da org carregar e estourava MissingOrgContextError.
    enabled: isDemoMode || !!activeOrgId,
    queryFn: isDemoMode
      ? () => DEMO_PERFORMANCE
      : async (): Promise<DayPerformance[]> => {
          const now = new Date();
          const sevenDaysAgo = new Date(now);
          sevenDaysAgo.setDate(now.getDate() - 6);
          sevenDaysAgo.setHours(0, 0, 0, 0);

          const { data: companies, error } = await db
            .from("companies")
            .select("created_at, ipc_score")
            .gte("created_at", sevenDaysAgo.toISOString())
            .order("created_at", { ascending: true });

          if (error) throw error;

          const dayMap = new Map<string, { raspadas: number; qualificadas: number }>();

          for (let i = 0; i < 7; i++) {
            const d = new Date(sevenDaysAgo);
            d.setDate(sevenDaysAgo.getDate() + i);
            const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
            dayMap.set(key, { raspadas: 0, qualificadas: 0 });
          }

          (companies ?? []).forEach((c) => {
            const d = new Date(c.created_at);
            const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
            const entry = dayMap.get(key);
            if (entry) {
              entry.raspadas++;
              if (isQualifiedScore(c.ipc_score)) entry.qualificadas++;
            }
          });

          const result: DayPerformance[] = [];
          for (let i = 0; i < 7; i++) {
            const d = new Date(sevenDaysAgo);
            d.setDate(sevenDaysAgo.getDate() + i);
            const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
            const label = DAY_LABELS[d.getDay()];
            const entry = dayMap.get(key) || { raspadas: 0, qualificadas: 0 };
            result.push({ day: label, ...entry });
          }

          return result;
        },
    staleTime: isDemoMode ? Infinity : 30_000,
  });
}
