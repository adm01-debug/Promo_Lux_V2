import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import type { TablesUpdate } from "@/integrations/supabase/types";
import { avisarNoConsole } from "@/lib/consoleDeErro";
import { exigirLinhaGravada } from "@/lib/write-guard";
import {
  DMHistoryEntry,
  filterHistory,
  HistoryFilters,
  findRecentDuplicate,
  buildHistoryCsvRows,
} from "@/components/lux/lusha/historyUtils";
import { consultarHistoricoLusha, type HistoryQueryBuilder } from "@/components/lux/lusha/historyQuery";

export const HISTORY_FILTERS_KEY = "oraculo:historyFilters:v1";

type DMHistoryRow = {
  id: string;
  domain: string;
  linkedin_url: string | null;
  status: string;
  decision_makers_count: number;
  error_message: string | null;
  duration_ms: number | null;
  created_at: string;
  updated_at: string;
};

const rowToEntry = (r: DMHistoryRow): DMHistoryEntry => ({
  id: r.id,
  domain: r.domain,
  linkedin: r.linkedin_url,
  startedAt: r.created_at,
  finishedAt: r.updated_at,
  status: (["done", "failed", "cancelled", "processing", "queued"].includes(r.status)
    ? r.status
    : "failed") as DMHistoryEntry["status"],
  total: r.decision_makers_count ?? 0,
  message: r.error_message,
  durationMs: r.duration_ms ?? null,
});

type PersistedFilters = HistoryFilters;
const FILTROS_VAZIOS: PersistedFilters = { q: "", status: "all", from: "", to: "" };

export function loadPersistedFilters(): PersistedFilters {
  try {
    const raw = localStorage.getItem(HISTORY_FILTERS_KEY);
    if (!raw) return FILTROS_VAZIOS;
    const p = JSON.parse(raw) as Partial<PersistedFilters>;
    const allowedStatus: PersistedFilters["status"][] = ["all", "done", "failed", "cancelled", "processing", "queued"];
    return {
      q: typeof p.q === "string" ? p.q : "",
      status: allowedStatus.includes(p.status as PersistedFilters["status"]) ? (p.status as PersistedFilters["status"]) : "all",
      from: typeof p.from === "string" ? p.from : "",
      to: typeof p.to === "string" ? p.to : "",
    };
  } catch {
    return FILTROS_VAZIOS;
  }
}

/**
 * Histórico de buscas por domínio da Lusha: leitura no Supabase, sincronização
 * em tempo real, filtros persistidos e operações de escrita (criar, atualizar,
 * apagar uma entrada ou tudo).
 */
export function useHistoricoDeBuscas(activeOrgId: string | null | undefined) {
  const queryClient = useQueryClient();
  const currentHistoryIdRef = useRef<string | null>(null);

  const { data: dmHistory = [] } = useQuery({
    queryKey: ["lusha-dm-history", activeOrgId],
    queryFn: async () => {
      const { data, error } = await consultarHistoricoLusha(
        supabase.from("lusha_dm_search_history") as unknown as HistoryQueryBuilder,
        activeOrgId as string,
      );
      if (error) throw error;
      return ((data ?? []) as DMHistoryRow[]).map(rowToEntry);
    },
    enabled: !!activeOrgId,
    staleTime: 30_000,
  });

  // Sincronização em tempo real entre abas/dispositivos — com debounce para
  // evitar N refetches quando o backend emite dezenas de eventos em rajada
  // (auto-retry queue, importações em massa, etc.).
  useEffect(() => {
    // ADR-004: canal sem escopo recebe evento de todas as organizacoes. O nome leva o
    // user_id e o filtro repete o escopo, mesmo com a RLS ja restringindo por user_id.
    let cancelado = false;
    let debounceId: ReturnType<typeof setTimeout> | null = null;
    let canalAtual: ReturnType<typeof supabase.channel> | null = null;
    const scheduleInvalidate = () => {
      if (debounceId) clearTimeout(debounceId);
      debounceId = setTimeout(() => {
        queryClient.invalidateQueries({ queryKey: ["lusha-dm-history"] });
      }, 500);
    };

    void supabase.auth.getUser().then(({ data }) => {
      const uid = data?.user?.id;
      if (cancelado || !uid) return;
      const channel = supabase
        .channel(`private:${uid}:lusha-dm-history`, { config: { private: true } })
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "lusha_dm_search_history",
            filter: `organization_id=eq.${activeOrgId}`,
          },
          scheduleInvalidate,
        )
        .subscribe((status) => {
          if (status !== "SUBSCRIBED" && status !== "CLOSED") {
            avisarNoConsole("query", "[oraculo] realtime channel status:", status);
          }
        });
      canalAtual = channel;
    });

    return () => {
      cancelado = true;
      if (debounceId) clearTimeout(debounceId);
      if (canalAtual) supabase.removeChannel(canalAtual);
    };
  }, [queryClient, activeOrgId]);

  const startHistory = useCallback(
    async (entry: { domain: string; linkedin: string | null }): Promise<string | null> => {
      try {
        const { data: userRes } = await supabase.auth.getUser();
        const uid = userRes?.user?.id;
        if (!uid) return null;
        const { data, error } = await supabase
          .from("lusha_dm_search_history")
          .insert({
            user_id: uid,
            organization_id: activeOrgId,
            domain: entry.domain,
            linkedin_url: entry.linkedin,
            status: "queued",
            decision_makers_count: 0,
            duration_ms: 0,
          })
          .select("id")
          .single();
        if (error) return null;
        queryClient.invalidateQueries({ queryKey: ["lusha-dm-history"] });
        return data?.id ?? null;
      } catch {
        return null;
      }
    },
    [queryClient, activeOrgId],
  );

  const updateHistory = useCallback(
    async (
      id: string | null,
      patch: {
        status: DMHistoryEntry["status"];
        total?: number;
        message?: string | null;
        startedAt?: string;
      },
    ) => {
      if (!id) return;
      try {
        const payload: TablesUpdate<"lusha_dm_search_history"> = { status: patch.status };
        if (patch.total != null) payload.decision_makers_count = patch.total;
        if (patch.message !== undefined) payload.error_message = patch.message;
        if (patch.startedAt) {
          payload.duration_ms = Math.max(0, Date.now() - new Date(patch.startedAt).getTime());
        }
        await supabase.from("lusha_dm_search_history").update(payload).eq("id", id);
        queryClient.invalidateQueries({ queryKey: ["lusha-dm-history"] });
      } catch {
        /* silencioso */
      }
    },
    [queryClient],
  );

  const clearHistory = useCallback(async () => {
    try {
      const { data: userRes } = await supabase.auth.getUser();
      const uid = userRes?.user?.id;
      if (!uid) return;
      await supabase.from("lusha_dm_search_history").delete().eq("user_id", uid);
      queryClient.invalidateQueries({ queryKey: ["lusha-dm-history"] });
    } catch {
      /* ignore */
    }
  }, [queryClient]);

  // ── Exclusão individual de item do histórico ──
  const deleteHistoryEntry = useCallback(async (id: string) => {
    if (!id) return;
    try {
      const { data: userRes } = await supabase.auth.getUser();
      const uid = userRes?.user?.id;
      if (!uid) return;
      const { data, error } = await supabase
        .from("lusha_dm_search_history")
        .delete()
        .eq("id", id)
        .eq("user_id", uid) // defesa em profundidade além do RLS
        .select("id");
      if (error) throw error;
      exigirLinhaGravada(data, "A entrada não foi encontrada no seu histórico.");
      queryClient.invalidateQueries({ queryKey: ["lusha-dm-history"] });
      toast({ title: "Item removido", description: "A entrada foi removida do histórico." });
    } catch (err) {
      toast({
        title: "Falha ao remover",
        description: err instanceof Error ? err.message : String(err),
        variant: "destructive",
      });
    }
  }, [queryClient]);

  // ── Filtros do histórico (persistidos em localStorage) ──
  const [initialFilters] = useState(loadPersistedFilters);
  const [historyQ, setHistoryQ] = useState(initialFilters.q);
  const [historyStatus, setHistoryStatus] = useState<"all" | DMHistoryEntry["status"]>(initialFilters.status);
  const [historyFrom, setHistoryFrom] = useState<string>(initialFilters.from);
  const [historyTo, setHistoryTo] = useState<string>(initialFilters.to);

  useEffect(() => {
    try {
      localStorage.setItem(
        HISTORY_FILTERS_KEY,
        JSON.stringify({ q: historyQ, status: historyStatus, from: historyFrom, to: historyTo }),
      );
    } catch {
      /* quota/private mode — silencioso */
    }
  }, [historyQ, historyStatus, historyFrom, historyTo]);

  const limparFiltros = useCallback(() => {
    setHistoryQ("");
    setHistoryStatus("all");
    setHistoryFrom("");
    setHistoryTo("");
  }, []);

  const filtrosAtivos = historyQ !== "" || historyStatus !== "all" || historyFrom !== "" || historyTo !== "";

  const filteredHistory = useMemo(
    () => filterHistory(dmHistory, { q: historyQ, status: historyStatus, from: historyFrom, to: historyTo }),
    [dmHistory, historyQ, historyStatus, historyFrom, historyTo],
  );

  // ── Tempo médio por domínio (apenas buscas concluídas com sucesso) ──
  const avgDurationByDomain = useMemo(() => {
    const acc = new Map<string, { total: number; count: number }>();
    for (const h of dmHistory) {
      if (h.status !== "done" || !h.durationMs || h.durationMs <= 0) continue;
      const prev = acc.get(h.domain) ?? { total: 0, count: 0 };
      prev.total += h.durationMs;
      prev.count += 1;
      acc.set(h.domain, prev);
    }
    const map = new Map<string, number>();
    for (const [k, v] of acc.entries()) map.set(k, v.total / v.count);
    return map;
  }, [dmHistory]);

  const exportHistoryCsv = useCallback(
    (baixar: (rows: Array<Record<string, string | number>>, nome: string) => void) => {
      if (filteredHistory.length === 0) {
        toast({ title: "Nada para exportar", description: "Ajuste os filtros ou faça buscas antes de exportar." });
        return;
      }
      const rows = buildHistoryCsvRows(filteredHistory);
      const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
      baixar(rows, `oraculo-historico-${stamp}.csv`);
      toast({ title: "CSV exportado", description: `${rows.length} linha(s) baixada(s).` });
    },
    [filteredHistory],
  );

  const recentDuplicate = useCallback(
    (domain: string) => findRecentDuplicate(dmHistory, domain),
    [dmHistory],
  );

  return {
    dmHistory,
    filteredHistory,
    avgDurationByDomain,
    historyQ,
    setHistoryQ,
    historyStatus,
    setHistoryStatus,
    historyFrom,
    setHistoryFrom,
    historyTo,
    setHistoryTo,
    filtrosAtivos,
    limparFiltros,
    exportHistoryCsv,
    recentDuplicate,
    currentHistoryIdRef,
    startHistory,
    updateHistory,
    clearHistory,
    deleteHistoryEntry,
  };
}
