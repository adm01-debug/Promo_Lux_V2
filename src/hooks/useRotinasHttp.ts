import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

/** Uma rotina do cron e como as chamadas HTTP dela terminaram na janela. */
export interface ResumoDeRotina {
  jobname: string;
  chamadas: number;
  falhas: number;
  timeouts: number;
  ultimo_status: number | null;
  ultimo_erro: string | null;
  ultima_chamada: string | null;
  ultima_falha: string | null;
}

/** Estado de um trabalhador da raspagem (tabela `scrape_worker_state`). */
export interface EstadoDeTrabalhador {
  worker_name: string;
  next_run_at: string;
  last_run_at: string | null;
  last_batch_size: number;
  consecutive_empty_batches: number;
  updated_at: string;
}

/** Janelas oferecidas na tela; o arquivo do cron guarda 7 dias. */
export const JANELAS_DE_ROTINA = [
  { horas: 24, rotulo: "24 h" },
  { horas: 72, rotulo: "3 dias" },
  { horas: 168, rotulo: "7 dias" },
] as const;

export const CHAVE_ROTINAS_HTTP = "cron-http-resumo";
export const CHAVE_TRABALHADORES = "scrape-worker-state";

/**
 * Resumo por rotina das chamadas HTTP que o cron dispara para as edge
 * functions. Vem da RPC `cron_http_resumo`, que lê `cron_http_archive` (7 dias)
 * — a tabela é de infraestrutura e não tem leitura direta pelo front.
 */
export function useRotinasHttp(horas: number) {
  return useQuery<ResumoDeRotina[]>({
    queryKey: [CHAVE_ROTINAS_HTTP, horas],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("cron_http_resumo", {
        p_horas: horas,
      });
      if (error) throw error;
      return (data ?? []) as ResumoDeRotina[];
    },
    staleTime: 60_000,
    retry: false,
  });
}

/**
 * Trabalhadores da raspagem: quando cada um rodou, quando roda de novo e
 * quantos lotes vazios seguidos pegou. Leitura direta — a tabela tem policy de
 * SELECT só para admin e não tem `organization_id` (é de infraestrutura), por
 * isso não passa pelo wrapper de organização.
 */
export function useTrabalhadoresDaRaspagem() {
  return useQuery<EstadoDeTrabalhador[]>({
    queryKey: [CHAVE_TRABALHADORES],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("scrape_worker_state")
        .select(
          "worker_name, next_run_at, last_run_at, last_batch_size, consecutive_empty_batches, updated_at",
        )
        .order("worker_name");
      if (error) throw error;
      return (data ?? []) as EstadoDeTrabalhador[];
    },
    staleTime: 30_000,
    retry: false,
  });
}
