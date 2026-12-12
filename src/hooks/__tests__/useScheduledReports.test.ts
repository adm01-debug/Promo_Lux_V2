import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { createElement } from "react";

/**
 * Etapa 143 (G30-1): a aba de relatorios agendados nunca foi exercida. O que
 * este teste trava:
 *  - `sendNow` chama a edge function com o `report_id` (o disparo manual que a
 *    verificacao da etapa exige) e nao com qualquer outro corpo;
 *  - a resposta `skipped` nao e anunciada como envio feito -- a reserva por
 *    periodo faz o segundo clique voltar `skipped`, e o usuario precisa ver
 *    isso em vez de "Relatorio enviado";
 *  - `update` manda o `active` recebido, nunca `true` fixo: salvar a edicao de
 *    um relatorio pausado nao pode reativa-lo.
 */

type Chamada = { tabela: string; op: string; metodo: string; args: unknown[] };

const { dbMock, invokeMock, chamadas, toastMock, linhasGravadas } = vi.hoisted(() => {
  const chamadas: Chamada[] = [];
  // Linhas devolvidas pelo `.select("id")` da escrita: vazio simula a RLS
  // barrando o UPDATE (o PostgREST responde sucesso com zero linhas).
  const linhasGravadas: Array<{ id: string }> = [];
  const dbMock = {
    from: (tabela: string) => {
      let op = "";
      const b: Record<string, unknown> = {};
      const registra = (metodo: string) => (...args: unknown[]) => {
        if (!op) op = metodo;
        chamadas.push({ tabela, op, metodo, args });
        return b;
      };
      for (const m of ["update", "insert", "select", "eq", "is", "order", "limit"]) {
        b[m] = registra(m);
      }
      // `.select("id")` acompanha toda escrita: o hook confere a contagem para
      // nao anunciar sucesso quando a RLS barra o UPDATE.
      b.then = (ok: (v: unknown) => unknown, fail?: (e: unknown) => unknown) =>
        Promise.resolve({ data: linhasGravadas, error: null }).then(ok, fail);
      return b;
    },
  };
  return {
    dbMock,
    invokeMock: vi.fn(),
    chamadas,
    linhasGravadas,
    toastMock: { success: vi.fn(), error: vi.fn(), info: vi.fn() },
  };
});

vi.mock("@/integrations/supabase/withOrg", () => ({ db: dbMock }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: { functions: { invoke: invokeMock } },
}));
vi.mock("@/contexts/auth-context", () => ({ useAuth: () => ({ user: { id: "u1" } }) }));
vi.mock("@/contexts/active-org-context", () => ({
  useActiveOrganization: () => ({ activeOrgId: "org-1" }),
}));
vi.mock("sonner", () => ({ toast: toastMock }));

import { useScheduledReports } from "../useScheduledReports";

function wrapper({ children }: { children: ReactNode }) {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false, enabled: false }, mutations: { retry: false } },
  });
  return createElement(QueryClientProvider, { client: qc }, children);
}

const argsDe = (op: string, metodo: string) =>
  chamadas.filter((c) => c.op === op && c.metodo === metodo).map((c) => c.args);

beforeEach(() => {
  chamadas.length = 0;
  linhasGravadas.length = 0;
  linhasGravadas.push({ id: "rel-1" });
  invokeMock.mockReset();
  toastMock.success.mockReset();
  toastMock.error.mockReset();
  toastMock.info.mockReset();
});

describe("useScheduledReports.sendNow", () => {
  it("dispara a edge function com o report_id e avisa o envio", async () => {
    invokeMock.mockResolvedValue({ data: { ok: true, status: "sent", detail: null }, error: null });
    const { result } = renderHook(() => useScheduledReports(), { wrapper });

    await result.current.sendNow.mutateAsync("rel-1");

    expect(invokeMock).toHaveBeenCalledWith("send-scheduled-reports", {
      body: { report_id: "rel-1" },
    });
    expect(toastMock.success).toHaveBeenCalled();
    expect(toastMock.error).not.toHaveBeenCalled();
  });

  it("nao anuncia envio quando o periodo ja foi enviado (skipped)", async () => {
    invokeMock.mockResolvedValue({
      data: { ok: true, status: "skipped", detail: "Periodo ja enviado" },
      error: null,
    });
    const { result } = renderHook(() => useScheduledReports(), { wrapper });

    await result.current.sendNow.mutateAsync("rel-1");

    expect(toastMock.success).not.toHaveBeenCalled();
    expect(toastMock.info).toHaveBeenCalledWith("Nada a enviar", {
      description: "Periodo ja enviado",
    });
  });

  it("mostra a falha devolvida pela funcao em vez de sucesso", async () => {
    invokeMock.mockResolvedValue({
      data: { ok: true, status: "failed", detail: "todos os envios falharam" },
      error: null,
    });
    const { result } = renderHook(() => useScheduledReports(), { wrapper });

    await result.current.sendNow.mutateAsync("rel-1");

    expect(toastMock.success).not.toHaveBeenCalled();
    expect(toastMock.error).toHaveBeenCalledWith("Falha no envio", {
      description: "todos os envios falharam",
    });
  });
});

describe("useScheduledReports.update", () => {
  it("escrita barrada pelo banco vira erro na tela, nao 'salvo'", async () => {
    linhasGravadas.length = 0;
    const { result } = renderHook(() => useScheduledReports(), { wrapper });

    await expect(
      result.current.update.mutateAsync({
        id: "rel-1",
        name: "Resumo",
        metric: "conversion",
        frequency: "weekly",
        day_of_week: 1,
        day_of_month: null,
        hour_utc: 9,
        recipients: ["a@b.com"],
        active: false,
      }),
    ).rejects.toThrow("O agendamento não foi atualizado.");
    expect(toastMock.success).not.toHaveBeenCalled();
    expect(toastMock.error).toHaveBeenCalled();
  });

  it("preserva o active recebido e nao reativa relatorio pausado", async () => {
    const { result } = renderHook(() => useScheduledReports(), { wrapper });

    await result.current.update.mutateAsync({
      id: "rel-1",
      name: "Resumo",
      metric: "conversion",
      frequency: "weekly",
      day_of_week: 1,
      day_of_month: null,
      hour_utc: 9,
      recipients: ["a@b.com"],
      active: false,
    });

    const payload = argsDe("update", "update")[0][0] as Record<string, unknown>;
    expect(payload.active).toBe(false);
    expect(payload).not.toHaveProperty("id");
    expect(argsDe("update", "eq")).toContainEqual(["id", "rel-1"]);
  });
});
