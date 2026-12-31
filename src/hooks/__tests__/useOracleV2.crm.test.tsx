import { describe, expect, it, vi, beforeEach } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";

const invokeMock = vi.fn();
vi.mock("@/integrations/supabase/client", () => ({
  supabase: { functions: { invoke: (...a: unknown[]) => invokeMock(...a) } },
}));

const toastMock = {
  success: vi.fn(),
  error: vi.fn(),
  warning: vi.fn(),
  info: vi.fn(),
};
vi.mock("@/lib/aviso", () => ({ toast: toastMock }));

const { useOraclePushCrm, useCrmPull } = await import("../useOracleV2");

function novoTanque() {
  return new QueryClient({
    defaultOptions: { mutations: { retry: false }, queries: { retry: false } },
  });
}

function envolver(qc: QueryClient) {
  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={qc}>{children}</QueryClientProvider>
  );
}

beforeEach(() => {
  invokeMock.mockReset();
  Object.values(toastMock).forEach((f) => f.mockReset());
});

describe("useCrmPull — conferência do funil próprio (E107/substituto do Bitrix)", () => {
  it("chama a edge oracle-pull-crm com os contatos escolhidos", async () => {
    invokeMock.mockResolvedValue({
      data: {
        results: [],
        summary: {
          updated: 0,
          unchanged: 0,
          missing: 0,
          not_linked: 0,
          errors: 0,
        },
      },
      error: null,
    });
    const { result } = renderHook(() => useCrmPull(), {
      wrapper: envolver(novoTanque()),
    });
    await result.current.mutateAsync({ contact_ids: ["c1", "c2"], limite: 10 });
    expect(invokeMock).toHaveBeenCalledWith("oracle-pull-crm", {
      body: { contact_ids: ["c1", "c2"], limite: 10 },
    });
  });

  it("resume mudanças aplicadas sem alarmar", async () => {
    invokeMock.mockResolvedValue({
      data: {
        results: [],
        summary: {
          updated: 2,
          unchanged: 1,
          missing: 0,
          not_linked: 0,
          errors: 0,
        },
      },
      error: null,
    });
    const { result } = renderHook(() => useCrmPull(), {
      wrapper: envolver(novoTanque()),
    });
    await result.current.mutateAsync({ contact_ids: ["c1"] });
    await waitFor(() => expect(toastMock.success).toHaveBeenCalled());
    expect(toastMock.success.mock.calls[0][0]).toContain("2 atualizado");
    expect(toastMock.success.mock.calls[0][0]).toContain("1 sem mudança");
    expect(toastMock.error).not.toHaveBeenCalled();
  });

  it("avisa quando o card sumiu do funil, sem apagar nada no app", async () => {
    invokeMock.mockResolvedValue({
      data: {
        results: [],
        summary: {
          updated: 0,
          unchanged: 0,
          missing: 1,
          not_linked: 0,
          errors: 0,
        },
      },
      error: null,
    });
    const { result } = renderHook(() => useCrmPull(), {
      wrapper: envolver(novoTanque()),
    });
    await result.current.mutateAsync({ contact_ids: ["c1"] });
    await waitFor(() => expect(toastMock.success).toHaveBeenCalled());
    expect(toastMock.success.mock.calls[0][0]).toContain(
      "removido(s) do funil",
    );
  });

  it("grita erro quando nada foi atualizado e houve falha", async () => {
    invokeMock.mockResolvedValue({
      data: {
        results: [],
        summary: {
          updated: 0,
          unchanged: 0,
          missing: 0,
          not_linked: 0,
          errors: 3,
        },
      },
      error: null,
    });
    const { result } = renderHook(() => useCrmPull(), {
      wrapper: envolver(novoTanque()),
    });
    await result.current.mutateAsync({ contact_ids: ["c1"] });
    await waitFor(() => expect(toastMock.error).toHaveBeenCalled());
    expect(toastMock.error.mock.calls[0][0]).toContain("3 com erro");
  });

  it("falha da edge vira aviso de erro, não sucesso silencioso", async () => {
    invokeMock.mockResolvedValue({ data: null, error: new Error("timeout") });
    const { result } = renderHook(() => useCrmPull(), {
      wrapper: envolver(novoTanque()),
    });
    await expect(
      result.current.mutateAsync({ contact_ids: ["c1"] }),
    ).rejects.toThrow();
    await waitFor(() => expect(toastMock.error).toHaveBeenCalled());
    expect(toastMock.success).not.toHaveBeenCalled();
  });
});

describe("useOraclePushCrm — envio ao funil próprio", () => {
  it("resume o que foi para o funil, o que já existia e o que faltou dado", async () => {
    invokeMock.mockResolvedValue({
      data: {
        results: [],
        summary: { sent: 3, duplicates: 1, errors: 0, sem_dado: 2 },
        correlation_id: "x",
      },
      error: null,
    });
    const { result } = renderHook(() => useOraclePushCrm(), {
      wrapper: envolver(novoTanque()),
    });
    await result.current.mutateAsync({ contact_ids: ["c1"] });
    await waitFor(() => expect(toastMock.success).toHaveBeenCalled());
    const msg = toastMock.success.mock.calls[0][0];
    expect(msg).toContain("3 no funil");
    expect(msg).toContain("1 já existia");
    expect(msg).toContain("2 sem e-mail/telefone");
  });

  it("explica a conta sem organização em vez de mostrar o erro cru", async () => {
    invokeMock.mockResolvedValue({
      data: null,
      error: new Error("sem_organizacao"),
    });
    const { result } = renderHook(() => useOraclePushCrm(), {
      wrapper: envolver(novoTanque()),
    });
    await expect(
      result.current.mutateAsync({ contact_ids: ["c1"] }),
    ).rejects.toThrow();
    await waitFor(() => expect(toastMock.error).toHaveBeenCalled());
    expect(toastMock.error.mock.calls[0][0]).toMatch(
      /não está ligada a uma organização/,
    );
  });

  it("manda recarregar quando o contato já não serve para envio", async () => {
    invokeMock.mockResolvedValue({
      data: null,
      error: new Error("contatos_invalidos"),
    });
    const { result } = renderHook(() => useOraclePushCrm(), {
      wrapper: envolver(novoTanque()),
    });
    await expect(
      result.current.mutateAsync({ contact_ids: ["c1"] }),
    ).rejects.toThrow();
    await waitFor(() => expect(toastMock.error).toHaveBeenCalled());
    expect(toastMock.error.mock.calls[0][0]).toMatch(/Recarregue a página/);
  });
});
