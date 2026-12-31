import { useCallback, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useActiveOrganization } from "@/contexts/active-org-context";
import { toast } from "@/lib/aviso";

export interface WebScrapeTask {
  id: string;
  status: "queued" | "processing" | "succeeded" | "failed" | "dead";
  attempts: number;
  max_attempts: number;
  last_error: string | null;
  trace_id: string;
  url: string;
  result_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface WebScrapeResult {
  id: string;
  url: string;
  final_url: string | null;
  http_status: number | null;
  title: string | null;
  description: string | null;
  markdown: string | null;
  links: { href: string; text: string }[];
  extracted_json: unknown;
  bytes: number | null;
  duration_ms: number | null;
  fetched_at: string;
  partial_content: boolean;
}

export interface EnqueueOptions {
  url: string;
  formats?: ("markdown" | "html" | "links")[];
  extract_schema?: Record<string, unknown>;
  wait_for_ms?: number;
  max_bytes?: number;
  priority?: number;
}

async function invoke<T>(fn: string, body?: unknown, query?: Record<string, string>): Promise<T> {
  const url = new URL(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/${fn}`);
  if (query) Object.entries(query).forEach(([k, v]) => url.searchParams.set(k, v));
  const { data: session, error: sessionError } = await supabase.auth.getSession();
  // Sem sessao o fetch iria sem `Authorization` e voltaria 401 generico: falha
  // aqui com o motivo real, que o caller ja exibe.
  if (sessionError) throw new Error(`Sessão indisponível: ${sessionError.message}`);
  const token = session.session?.access_token;
  const res = await fetch(url.toString(), {
    method: body ? "POST" : "GET",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || json.message || `HTTP ${res.status}`);
  return json as T;
}

/** Enfileira uma URL para scraping. */
export function useEnqueueWebScrape() {
  const qc = useQueryClient();
  const { activeOrgId } = useActiveOrganization();
  return useMutation({
    // Sem organization_id o backend cai na primeira organizacao do usuario e a
    // raspagem e cobrada da conta errada.
    mutationFn: (opts: EnqueueOptions) =>
      invoke<{ task_id: string; trace_id: string; deduplicated?: boolean }>("web-scrape-enqueue", {
        ...opts,
        ...(activeOrgId ? { organization_id: activeOrgId } : {}),
      }),
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: ["web-scrape-tasks"] });
      toast.success(
        data.deduplicated
          ? "Tarefa já estava na fila — reaproveitada."
          : "URL enfileirada com sucesso.",
      );
    },
    onError: (e: Error) => toast.error(`Falha ao enfileirar: ${e.message}`),
  });
}

export interface WebScrapeDescoberta {
  ok: boolean;
  trace_id: string;
  home: string;
  encontradas: number;
  enfileiradas: Array<{ url: string; grupo: string; task_id: string | null; deduplicated?: boolean }>;
  falhas: Array<{ url: string; motivo: string }>;
}

/**
 * Descobre as páginas de contato/equipe/carreiras/produtos a partir da home e
 * enfileira só elas, em vez de raspar o site inteiro.
 */
export function useDescobrirPaginasWebScrape() {
  const qc = useQueryClient();
  const { activeOrgId } = useActiveOrganization();
  return useMutation({
    mutationFn: (opts: { url: string; max_paginas?: number }) =>
      invoke<WebScrapeDescoberta>("web-scrape-discover", {
        ...opts,
        ...(activeOrgId ? { organization_id: activeOrgId } : {}),
      }),
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: ["web-scrape-tasks"] });
      if (data.encontradas === 0) {
        toast.info("Nenhuma página de contato, equipe, carreiras ou produtos encontrada nessa home.");
        return;
      }
      const falhas = data.falhas.length ? ` (${data.falhas.length} falharam)` : "";
      toast.success(`${data.enfileiradas.length} página(s) enfileirada(s)${falhas}.`);
    },
    onError: (e: Error) => toast.error(`Falha ao descobrir páginas: ${e.message}`),
  });
}

/** Lista as tasks recentes da organização ativa. */
export function useWebScrapeTasks(limit = 50) {
  const { activeOrgId } = useActiveOrganization();
  return useQuery({
    queryKey: ["web-scrape-tasks", limit, activeOrgId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("web_scrape_queue")
        .select("id, url, status, attempts, max_attempts, last_error, trace_id, result_id, created_at, updated_at")
        .order("created_at", { ascending: false })
        .limit(limit);
      if (error) throw error;
      return (data ?? []) as WebScrapeTask[];
    },
    refetchInterval: 5_000,
  });
}

/** Detalhes de uma task específica (com resultado). */
export function useWebScrapeStatus(taskId: string | null) {
  return useQuery({
    queryKey: ["web-scrape-status", taskId],
    enabled: !!taskId,
    queryFn: async () => {
      if (!taskId) return null;
      return invoke<{ task: WebScrapeTask; result: WebScrapeResult | null }>(
        "web-scrape-status",
        undefined,
        { task_id: taskId },
      );
    },
    refetchInterval: (query) => {
      const s = query.state.data?.task?.status;
      return s === "queued" || s === "processing" ? 3_000 : false;
    },
  });
}

/** Aciona a extração AI para uma task já concluída. */
export function useWebScrapeExtract() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: { task_id: string; schema: Record<string, unknown>; instruction?: string }) =>
      invoke<{
        extracted: unknown;
        descartados?: Array<{ campo: string; motivo: string; esperado: string; recebido: string }>;
        usage: unknown;
      }>("web-scrape-extract", input),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ["web-scrape-status", vars.task_id] });
      toast.success("Extração concluída.");
    },
    onError: (e: Error) => toast.error(`Falha na extração: ${e.message}`),
  });
}

/** Reprocessa a DLQ do motor web. */
export function useReplayWebDlq() {
  const qc = useQueryClient();
  return useMutation<number, Error, number | undefined>({
    mutationFn: async (limit) => {
      const p_limit = limit ?? 100;
      // Usa a assinatura nova (p_limit), que exige admin da organizacao e grava
      // auditoria. A assinatura antiga (_limit) aceitava qualquer membro e foi
      // removida na migration 20261205160000.
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data, error } = await (supabase.rpc as any)("replay_web_dead_letter_batch", { p_limit });
      if (error) throw error;
      return Number((data as { replayed_count?: number } | null)?.replayed_count ?? 0);
    },
    onSuccess: (count) => {
      qc.invalidateQueries({ queryKey: ["web-scrape-tasks"] });
      toast.success(`${count} tarefas reenviadas para a fila.`);
    },
    onError: (e) => toast.error(`Falha ao reprocessar DLQ: ${e.message}`),
  });
}

/** Métricas de saúde da DLQ web. */
export function useWebDlqHealth() {
  const { activeOrgId } = useActiveOrganization();
  // A RPC já filtra por organização no banco, mas o cache do cliente não: sem
  // `activeOrgId` na chave a tela mostraria a pendência da org anterior (G1-2).
  return useQuery({
    queryKey: ["web-dlq-health", activeOrgId],
    enabled: Boolean(activeOrgId),
    queryFn: async () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data, error } = await (supabase.rpc as any)("web_dlq_health_metrics");
      if (error) throw error;
      const row = Array.isArray(data) ? data[0] : data;
      return (row ?? null) as { total_items: number; pending_items: number; replayed_items: number } | null;
    },
    refetchInterval: 30_000,
  });
}

/** Estado auxiliar de UI para o painel. */
export function useWebScrapeState() {
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const select = useCallback((id: string | null) => setSelectedTaskId(id), []);
  return { selectedTaskId, select };
}
