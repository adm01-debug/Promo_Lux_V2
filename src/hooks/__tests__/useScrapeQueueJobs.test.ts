import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook } from "@testing-library/react";

/**
 * Guarda da etapa 269 — progresso das tarefas de raspagem enfileiradas.
 *
 * Contrato que o painel depende:
 *  - a chave COMECA com "scrape-jobs", para que `useRealtimeScrapeJobs`
 *    (que invalida esse prefixo) atualize o progresso ao vivo sem canal novo;
 *  - sem job ligado a nenhuma tarefa, nao ha consulta;
 *  - `results_count` nulo no banco aparece como 0, nao como "—".
 */

type QueryOptions = {
  queryKey: unknown[];
  enabled?: boolean;
  queryFn?: () => Promise<unknown>;
};

const state = vi.hoisted(() => {
  const dados = {
    captured: [] as QueryOptions[],
    ids: [] as unknown[],
    resposta: { data: [] as unknown[], error: null as unknown },
  };
  return dados;
});

vi.mock("@tanstack/react-query", () => ({
  useQuery: (options: QueryOptions) => {
    state.captured.push(options);
    return { data: undefined, isLoading: true, isError: false, error: null };
  },
}));

vi.mock("@/contexts/active-org-context", () => ({
  useActiveOrganization: () => ({ activeOrgId: "org-1", activeOrg: null, setActive: () => undefined }),
}));

vi.mock("@/integrations/supabase/withOrg", () => ({
  db: {
    from: () => {
      const b: Record<string, unknown> = {};
      b.select = () => b;
      b.in = (_col: string, ids: unknown[]) => {
        state.ids = ids;
        return Promise.resolve(state.resposta);
      };
      return b;
    },
  },
}));

import { useScrapeQueueJobs } from "@/hooks/useScrapeQueueJobs";

beforeEach(() => {
  state.captured.length = 0;
  state.ids = [];
  state.resposta = { data: [], error: null };
});

const ultima = () => state.captured[state.captured.length - 1];

describe("useScrapeQueueJobs", () => {
  it("usa o prefixo que o realtime de scrape_jobs invalida", () => {
    renderHook(() => useScrapeQueueJobs(["job-1"]));
    expect(ultima().queryKey[0]).toBe("scrape-jobs");
  });

  it("nao consulta quando nenhuma tarefa tem job ligado", () => {
    renderHook(() => useScrapeQueueJobs([]));
    expect(ultima().enabled).toBe(false);
  });

  it("deduplica e ordena os ids para a chave nao variar com a ordem da fila", () => {
    renderHook(() => useScrapeQueueJobs(["b", "a", "b"]));
    const daOrdem1 = JSON.stringify(ultima().queryKey);
    renderHook(() => useScrapeQueueJobs(["a", "b"]));
    expect(JSON.stringify(ultima().queryKey)).toBe(daOrdem1);
    expect(daOrdem1).toContain("a,b");
  });

  it("indexa por id e normaliza results_count nulo para 0", async () => {
    state.resposta = {
      data: [
        { id: "job-1", name: "Padarias SP", status: "completed", results_count: null, error_message: null },
        { id: "job-2", name: "Bares RJ", status: "running", results_count: 7, error_message: null },
      ],
      error: null,
    };
    renderHook(() => useScrapeQueueJobs(["job-1", "job-2"]));
    const jobs = (await ultima().queryFn!()) as Array<{ id: string; results_count: number }>;
    expect(state.ids).toEqual(["job-1", "job-2"]);
    expect(jobs.find((j) => j.id === "job-1")!.results_count).toBe(0);
    expect(jobs.find((j) => j.id === "job-2")!.results_count).toBe(7);
  });

  it("propaga erro da consulta em vez de devolver lista vazia", async () => {
    state.resposta = { data: [], error: new Error("boom") };
    renderHook(() => useScrapeQueueJobs(["job-1"]));
    await expect(ultima().queryFn!()).rejects.toThrow("boom");
  });
});
