import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { createElement } from "react";

/**
 * R1.7: excluir workspace nunca funcionou. O DELETE direto em `organizations`
 * e filtrado pela policy (HTTP 200 com `[]`) e `audit_logs` travava a FK; a
 * operacao real vive na RPC `excluir_workspace`, que so o dono chama e exige o
 * nome exato do workspace como confirmacao. Estes testes cobrem o que a tela
 * depende: a RPC certa, com os argumentos certos, o resultado e o erro.
 */
const rpcMock = vi.fn();

vi.mock("@/integrations/supabase/client", () => ({
  supabase: { rpc: (...args: unknown[]) => rpcMock(...args) },
}));

import { useDeleteOrganization } from "../useOrganizations";

function wrapper({ children }: { children: ReactNode }) {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return createElement(QueryClientProvider, { client: qc }, children);
}

describe("useDeleteOrganization", () => {
  beforeEach(() => {
    rpcMock.mockReset();
  });

  it("chama excluir_workspace com o id e o nome exato digitado", async () => {
    rpcMock.mockResolvedValue({
      data: {
        organizacao: "org-1",
        nome: "Acme",
        membros: 2,
        audit_logs_arquivados: 41,
      },
      error: null,
    });
    const { result } = renderHook(() => useDeleteOrganization("org-1"), {
      wrapper,
    });

    result.current.mutate("Acme");

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(rpcMock).toHaveBeenCalledTimes(1);
    expect(rpcMock).toHaveBeenCalledWith("excluir_workspace", {
      p_org: "org-1",
      p_confirmacao: "Acme",
    });
    expect(result.current.data).toMatchObject({
      nome: "Acme",
      membros: 2,
      audit_logs_arquivados: 41,
    });
  });

  it("propaga o erro do banco em vez de fingir sucesso", async () => {
    rpcMock.mockResolvedValue({
      data: null,
      error: { message: "para excluir, digite o nome exato do workspace" },
    });
    const { result } = renderHook(() => useDeleteOrganization("org-1"), {
      wrapper,
    });

    result.current.mutate("nome errado");

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect((result.current.error as Error).message).toBe(
      "para excluir, digite o nome exato do workspace",
    );
  });

  it("recusa chamar a RPC sem workspace ativo", async () => {
    const { result } = renderHook(() => useDeleteOrganization(null), {
      wrapper,
    });

    result.current.mutate("Acme");

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(rpcMock).not.toHaveBeenCalled();
    expect((result.current.error as Error).message).toBe("Workspace ausente");
  });
});
