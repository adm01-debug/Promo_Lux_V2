import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { db } from "@/integrations/supabase/withOrg";
import { useActiveOrganization } from "@/contexts/active-org-context";
import { toast } from "@/lib/aviso";

export interface ScrapeQueueItem {
  id: string;
  organization_id: string;
  scrape_job_id: string | null;
  source: string;
  payload: Record<string, unknown>;
  status: "queued" | "processing" | "succeeded" | "dead";
  attempts: number;
  max_attempts: number;
  priority: number;
  next_run_at: string;
  last_error: string | null;
  locked_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface DeadLetterItem {
  id: string;
  queue_id: string | null;
  organization_id: string;
  scrape_job_id: string | null;
  source: string;
  payload: Record<string, unknown>;
  attempts: number;
  last_error: string | null;
  failed_at: string;
  replayed_at: string | null;
  created_at: string;
}

export function useScrapeQueue() {
  const { activeOrgId } = useActiveOrganization();
  return useQuery({
    queryKey: ["scrape-queue", activeOrgId],
    queryFn: async (): Promise<ScrapeQueueItem[]> => {
      const { data, error } = await db
        .from("scrape_queue")
        .select("*")
        .order("next_run_at", { ascending: true })
        .limit(200);
      if (error) throw error;
      return (data ?? []) as ScrapeQueueItem[];
    },
    // Etapa 209: sem organizacao ativa o wrapper lanca; nao vale disparar.
    enabled: !!activeOrgId,
    refetchInterval: 15_000,
  });
}

export function useDeadLetterQueue() {
  const { activeOrgId } = useActiveOrganization();
  return useQuery({
    queryKey: ["scrape-dead-letter", activeOrgId],
    queryFn: async (): Promise<DeadLetterItem[]> => {
      const { data, error } = await db
        .from("scrape_dead_letter")
        .select("*")
        .order("failed_at", { ascending: false })
        .limit(200);
      if (error) throw error;
      return (data ?? []) as DeadLetterItem[];
    },
    enabled: !!activeOrgId,
    refetchInterval: 30_000,
  });
}

export function useReplayDeadLetter() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (dlqId: string) => {
      const { data, error } = await supabase.rpc("replay_dead_letter", { _dlq_id: dlqId });
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["scrape-queue"] });
      qc.invalidateQueries({ queryKey: ["scrape-dead-letter"] });
      toast.success("Tarefa reenviada para a fila.");
    },
    onError: (err: Error) => {
      toast.error(`Falha ao reprocessar: ${err.message}`);
    },
  });
}

export function useReplayDeadLetterBatch() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (organizationId?: string) => {
      const { data, error } = await supabase.rpc("replay_dead_letter_batch", {
        ...(organizationId ? { _organization_id: organizationId } : {}),
        _limit: 500,
      });
      if (error) throw error;
      return (data ?? 0) as number;
    },
    onSuccess: (count) => {
      qc.invalidateQueries({ queryKey: ["scrape-queue"] });
      qc.invalidateQueries({ queryKey: ["scrape-dead-letter"] });
      if (count > 0) {
        toast.success(`${count} tarefa(s) reenviada(s) para a fila.`);
      } else {
        toast.info("Nenhuma tarefa pendente na dead-letter para reprocessar.");
      }
    },
    onError: (err: Error) => {
      toast.error(`Falha ao reprocessar em lote: ${err.message}`);
    },
  });
}

export function usePurgeDeadLetter() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.rpc("purge_dead_letter", {
        _replayed_retention_days: 30,
        _stale_retention_days: 90,
      });
      if (error) throw error;
      return (data ?? 0) as number;
    },
    onSuccess: (count) => {
      qc.invalidateQueries({ queryKey: ["scrape-dead-letter"] });
      if (count > 0) {
        toast.success(`${count} item(ns) expurgado(s) da dead-letter.`);
      } else {
        toast.info("Nenhum item elegível para expurgo no momento.");
      }
    },
    onError: (err: Error) => {
      toast.error(`Falha ao expurgar: ${err.message}`);
    },
  });
}
