import { useCallback } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { db } from "@/integrations/supabase/withOrg";
import { useActiveOrganization } from "@/contexts/active-org-context";
import { toast } from "@/hooks/use-toast";
import { exigirLinhaGravada } from "@/lib/write-guard";

/** H10 — stream de auditoria para SIEM (webhook externo NDJSON/CEF/JSON). */
export type FormatoStream = "ndjson" | "cef" | "json";

export const FORMATOS_STREAM: { valor: FormatoStream; rotulo: string }[] = [
  { valor: "ndjson", rotulo: "NDJSON (um evento por linha)" },
  { valor: "json", rotulo: "JSON (array)" },
  { valor: "cef", rotulo: "CEF (ArcSight / QRadar)" },
];

export interface AuditStream {
  id: string;
  organization_id: string;
  name: string;
  endpoint_url: string;
  format: FormatoStream;
  auth_header_name: string;
  auth_hint: string | null;
  filters_actions: string[];
  filters_tables: string[];
  is_active: boolean;
  cursor_created_at: string | null;
  cursor_id: string | null;
  last_delivered_at: string | null;
  failure_count: number;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface AuditStreamDelivery {
  id: string;
  stream_id: string;
  status: "sent" | "failed" | "empty" | "blocked";
  row_count: number;
  http_status: number | null;
  error: string | null;
  duration_ms: number | null;
  created_at: string;
}

export interface SalvarStreamInput {
  id?: string | null;
  name: string;
  endpointUrl: string;
  format: FormatoStream;
  authHeaderName: string;
  /** Ausente = preserva o segredo atual (edição sem redigitar). */
  authValue?: string | null;
  filtersActions?: string[];
  filtersTables?: string[];
}

const COLUNAS_STREAM =
  "id, organization_id, name, endpoint_url, format, auth_header_name, auth_hint, filters_actions, filters_tables, is_active, cursor_created_at, cursor_id, last_delivered_at, failure_count, created_by, created_at, updated_at";

const COLUNAS_ENTREGA = "id, stream_id, status, row_count, http_status, error, duration_ms, created_at";

function asError(erro: unknown): Error {
  if (erro instanceof Error) return erro;
  const msg = (erro as { message?: string } | null)?.message;
  return new Error(msg ?? "Erro inesperado");
}

export function useAuditLogStreams() {
  const { activeOrgId: orgId } = useActiveOrganization();
  const qc = useQueryClient();

  const streamsQuery = useQuery({
    queryKey: ["audit-log-streams", orgId],
    enabled: !!orgId,
    queryFn: async (): Promise<AuditStream[]> => {
      const { data, error } = await db
        .from("audit_log_streams")
        .select(COLUNAS_STREAM)
        .eq("organization_id", orgId!)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as AuditStream[];
    },
  });

  const streams = streamsQuery.data ?? [];
  const ids = streams.map((s) => s.id).join(",");

  const entregasQuery = useQuery({
    queryKey: ["audit-log-stream-deliveries", orgId, ids],
    enabled: !!orgId && ids.length > 0,
    queryFn: async (): Promise<Record<string, AuditStreamDelivery[]>> => {
      const { data, error } = await db
        .from("audit_log_stream_deliveries")
        .select(COLUNAS_ENTREGA)
        .eq("organization_id", orgId!)
        .in("stream_id", streams.map((s) => s.id))
        .order("created_at", { ascending: false })
        .limit(120);
      if (error) throw error;
      const porStream: Record<string, AuditStreamDelivery[]> = {};
      for (const linha of (data ?? []) as AuditStreamDelivery[]) {
        const lista = porStream[linha.stream_id] ?? (porStream[linha.stream_id] = []);
        if (lista.length < 5) lista.push(linha);
      }
      return porStream;
    },
  });

  const salvar = useMutation({
    mutationFn: async (input: SalvarStreamInput) => {
      const { data, error } = await supabase.rpc("audit_stream_save", {
        _stream_id: input.id ?? null,
        _name: input.name,
        _endpoint_url: input.endpointUrl,
        _format: input.format,
        _auth_header_name: input.authHeaderName,
        _auth_value: input.authValue ?? null,
        _filters_actions: input.filtersActions ?? [],
        _filters_tables: input.filtersTables ?? [],
      });
      if (error) throw asError(error.message);
      exigirLinhaGravada(data ? [data] : null, "audit_log_streams");
      return data as string;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["audit-log-streams", orgId] });
      toast({ title: "Stream salvo", description: "A credencial do endpoint foi cifrada no banco." });
    },
    onError: (e: Error) => {
      toast({ variant: "destructive", title: "Não foi possível salvar o stream", description: e.message });
    },
  });

  const alternarAtivo = useMutation({
    mutationFn: async ({ id, ativo }: { id: string; ativo: boolean }) => {
      const { data, error } = await db
        .from("audit_log_streams")
        .update({ is_active: ativo })
        .eq("id", id)
        .select("id")
        .maybeSingle();
      if (error) throw asError(error.message);
      exigirLinhaGravada(data ? [data] : null, "audit_log_streams");
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["audit-log-streams", orgId] }),
    onError: (e: Error) => {
      toast({ variant: "destructive", title: "Não foi possível alterar o stream", description: e.message });
    },
  });

  const remover = useMutation({
    mutationFn: async (id: string) => {
      const { data, error } = await supabase.rpc("audit_stream_delete", { _stream_id: id });
      if (error) throw asError(error.message);
      void data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["audit-log-streams", orgId] });
      toast({ title: "Stream removido" });
    },
    onError: (e: Error) => {
      toast({ variant: "destructive", title: "Não foi possível remover o stream", description: e.message });
    },
  });

  const recarregar = useCallback(() => {
    qc.invalidateQueries({ queryKey: ["audit-log-streams", orgId] });
    qc.invalidateQueries({ queryKey: ["audit-log-stream-deliveries", orgId] });
  }, [qc, orgId]);

  return {
    streams,
    entregasPorStream: entregasQuery.data ?? {},
    carregando: streamsQuery.isLoading,
    erro: streamsQuery.error ? asError(streamsQuery.error).message : null,
    recarregar,
    salvar,
    alternarAtivo,
    remover,
  };
}

/** Dispara a entrega agora (edge `audit-stream-runner`) para o stream indicado. */
export async function entregarStreamAgora(streamId: string, dryRun = false) {
  const { data, error } = await supabase.functions.invoke("audit-stream-runner", {
    body: { stream_id: streamId, dry_run: dryRun },
  });
  if (error) {
    const detalhe = (data as { detail?: string; error?: string } | null)?.detail
      ?? (data as { error?: string } | null)?.error
      ?? error.message;
    throw new Error(detalhe);
  }
  const resposta = data as {
    ok: boolean;
    processados: number;
    resultados: { stream_id: string; status: string; row_count: number; http_status?: number | null; error?: string }[];
  };
  const proprio = resposta.resultados?.find((r) => r.stream_id === streamId) ?? resposta.resultados?.[0] ?? null;
  return { ...resposta, proprio };
}