import { describe, expect, it, vi } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";

const estado = vi.hoisted(() => ({
  linhas: [] as unknown[],
  filtros: [] as unknown[][],
}));

vi.mock("@/contexts/auth-context", () => ({
  useAuth: () => ({ user: { id: "u1" } }),
}));
vi.mock("@/integrations/supabase/withOrg", () => {
  const consulta = {
    select: () => consulta,
    eq: (...a: unknown[]) => (estado.filtros.push(a), consulta),
    is: (...a: unknown[]) => (estado.filtros.push(a), consulta),
    limit: async () => ({ data: estado.linhas, error: null }),
  };
  return { db: { from: () => consulta } };
});

import { useContaDeEnvio } from "../useContaDeEnvio";

const montar = (habilitado: boolean) => {
  const qc = new QueryClient();
  return renderHook(() => useContaDeEnvio(habilitado), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={qc}>{children}</QueryClientProvider>
    ),
  });
};

describe("useContaDeEnvio", () => {
  it("usa a mesma regra do motor e responde se ha conta", async () => {
    const vazio = montar(true);
    await waitFor(() => expect(vazio.result.current.data).toBe(false));
    expect(estado.filtros).toEqual([
      ["user_id", "u1"],
      ["active", true],
      ["reconnect_required", false],
    ]);
    estado.linhas = [{ id: "ct" }];
    const comConta = montar(true);
    await waitFor(() => expect(comConta.result.current.data).toBe(true));
  });

  it("desligado nao consulta nem afirma nada", () => {
    expect(montar(false).result.current.data).toBeUndefined();
  });
});
