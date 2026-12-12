import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { createElement } from "react";

/**
 * Etapa 068 (vazamento entre clientes na pagina publica de status) + etapa 300
 * (consulta crua fora do wrapper de organizacao).
 *
 * O que estes testes travam:
 *   - `incidents` so e lido/escrito pelo wrapper `db` (filtro por organizacao
 *     ativa, falha fechado sem organizacao). Antes era `supabase.from` cru.
 *   - a marca de divulgacao (`is_public`) so vai no payload quando o chamador
 *     decidiu: omitida, o banco grava o default `false` e o incidente nasce
 *     interno. E essa marca que a RPC publica filtra.
 *
 * O comportamento no banco (incidente de outra organizacao com is_public=false
 * nao sai no payload de `get_public_status()`; com true sai; so admin liga a
 * marca) e provado em `supabase/tests/status_page_incidente_publico.sql`, que
 * precisa de Postgres descartavel e por isso nao roda no vitest.
 */

type Chamada = { tabela: string; op: string; metodo: string; args: unknown[] };

const { dbMock, supabaseMock, chamadas } = vi.hoisted(() => {
  const chamadas: Chamada[] = [];
  const builder = (tabela: string) => {
    let op = "";
    const b: Record<string, unknown> = {};
    const registra = (metodo: string) => (...args: unknown[]) => {
      if (!op) op = metodo;
      chamadas.push({ tabela, op, metodo, args });
      return b;
    };
    for (const m of ["update", "insert", "select", "eq", "is", "order"]) b[m] = registra(m);
    b.single = () => Promise.resolve({ data: { id: "inc-1" }, error: null });
    // Escritas que pedem o retorno (item 137) recebem a linha afetada; leituras
    // continuam devolvendo lista vazia.
    b.then = (ok: (v: unknown) => unknown, fail?: (e: unknown) => unknown) =>
      Promise.resolve({ data: op === "update" ? [{ id: "inc-1" }] : [], error: null }).then(ok, fail);
    return b;
  };
  return {
    chamadas,
    dbMock: { from: (tabela: string) => builder(tabela) },
    supabaseMock: {
      from: () => {
        throw new Error("incidents nao pode usar supabase.from cru (etapa 300)");
      },
      rpc: () => Promise.resolve({ data: null, error: null }),
    },
  };
});

vi.mock("@/integrations/supabase/withOrg", () => ({ db: dbMock }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: supabaseMock }));

import { useSaveIncident, useIncidents, useResolveIncident } from "../useStatusPage";

function wrapper({ children }: { children: ReactNode }) {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return createElement(QueryClientProvider, { client: qc }, children);
}

const payloadDe = (op: string) =>
  chamadas.find((c) => c.op === op && c.metodo === op)?.args[0] as Record<string, unknown> | undefined;

beforeEach(() => {
  chamadas.length = 0;
});

describe("useSaveIncident / divulgacao na pagina publica", () => {
  it("nao manda is_public quando o chamador nao decidiu (incidente nasce interno)", async () => {
    const { result } = renderHook(() => useSaveIncident(), { wrapper });
    await result.current.mutateAsync({
      title: "  Fila travada  ",
      impact: "major",
      status: "investigating",
      components: ["web-scrape-worker"],
      body: "texto interno",
    });

    const payload = payloadDe("insert");
    expect(payload).toBeDefined();
    expect("is_public" in (payload ?? {})).toBe(false);
    expect(payload?.title).toBe("Fila travada");
  });

  it("manda is_public = true quando o admin decide divulgar", async () => {
    const { result } = renderHook(() => useSaveIncident(), { wrapper });
    await result.current.mutateAsync({
      title: "Fila travada",
      impact: "major",
      status: "investigating",
      components: [],
      is_public: true,
    });
    expect(payloadDe("insert")?.is_public).toBe(true);
  });

  it("permite tirar da pagina publica (is_public = false) num incidente existente", async () => {
    const { result } = renderHook(() => useSaveIncident(), { wrapper });
    await result.current.mutateAsync({
      id: "inc-9",
      title: "Fila travada",
      impact: "major",
      status: "monitoring",
      components: [],
      is_public: false,
    });
    expect(payloadDe("update")?.is_public).toBe(false);
  });
});

describe("incidents passa pelo wrapper de organizacao (etapa 300)", () => {
  it("a leitura usa db.from, nao supabase.from", async () => {
    const { result } = renderHook(() => useIncidents(), { wrapper });
    await vi.waitFor(() => expect(result.current.isSuccess || result.current.isError).toBe(true));
    expect(chamadas.some((c) => c.tabela === "incidents" && c.metodo === "select")).toBe(true);
    expect(result.current.isError).toBe(false);
  });

  it("resolver um incidente usa db.from", async () => {
    const { result } = renderHook(() => useResolveIncident(), { wrapper });
    await result.current.mutateAsync("inc-1");
    const update = chamadas.find((c) => c.op === "update" && c.metodo === "update");
    expect(update?.tabela).toBe("incidents");
    expect((update?.args[0] as Record<string, unknown>).status).toBe("resolved");
  });
});
