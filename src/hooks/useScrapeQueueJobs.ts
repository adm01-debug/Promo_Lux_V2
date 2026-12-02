import { useQuery } from "@tanstack/react-query";
import { db } from "@/integrations/supabase/withOrg";
import { useActiveOrganization } from "@/contexts/active-org-context";

/**
 * Progresso das tarefas de raspagem enfileiradas (etapa 269).
 *
 * `scrape_queue` guarda o estado da *entrega* (na fila, processando, dead-letter),
 * mas não diz quantos resultados já chegaram — isso vive em `scrape_jobs`. Este
 * hook resolve os jobs das tarefas visíveis em UMA consulta escopada pela org
 * (`db` aplica `organization_id`), para o painel mostrar estado + resultados.
 *
 * A chave começa com `"scrape-jobs"` de propósito: `useRealtimeScrapeJobs`
 * (já ativo em `src/pages/Monitoring.tsx`) invalida esse prefixo a cada
 * transição de status, então o progresso atualiza ao vivo sem canal novo.
 */
export interface ScrapeQueueJobProgress {
  id: string;
  name: string;
  status: string;
  results_count: number;
  error_message: string | null;
}

export function useScrapeQueueJobs(jobIds: string[]) {
  const { activeOrgId } = useActiveOrganization();
  // Ordenado e deduplicado para a chave de cache não variar com a ordem da fila.
  const ids = Array.from(new Set(jobIds)).sort();

  const query = useQuery({
    queryKey: ["scrape-jobs", "queue-progress", activeOrgId, ids.join(",")],
    enabled: !!activeOrgId && ids.length > 0,
    queryFn: async (): Promise<ScrapeQueueJobProgress[]> => {
      const { data, error } = await db
        .from("scrape_jobs")
        .select("id, name, status, results_count, error_message")
        .in("id", ids);
      if (error) throw error;
      return (data ?? []).map((j) => ({
        id: j.id,
        name: j.name,
        status: j.status,
        results_count: j.results_count ?? 0,
        error_message: j.error_message,
      }));
    },
  });

  const byId = new Map((query.data ?? []).map((j) => [j.id, j]));
  return { byId, isLoading: query.isLoading, isError: query.isError, error: query.error };
}
