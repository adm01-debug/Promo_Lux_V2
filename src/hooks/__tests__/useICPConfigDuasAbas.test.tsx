// E167 (Q04-J4): duas abas editando o mesmo perfil ideal. A decisão registrada
// aqui é "o último grava": a segunda escrita não é barrada por versão e a pessoa
// recebe a confirmação. Um perfil ativo por organização é garantido no banco
// (scripts/sql/check-perfil-ideal.sql).
import { describe, expect, it, vi } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import type { SupabaseCall } from "@/test/mockSupabaseClient";

const chamadas = vi.hoisted(() => [] as SupabaseCall[]);
const aviso = vi.hoisted(() => vi.fn());

vi.mock("@/integrations/supabase/client", async () => {
  const { createSupabaseClientMock } =
    await import("@/test/mockSupabaseClient");
  return {
    supabase: createSupabaseClientMock({
      result: () => ({ data: [{ id: "perfil-1" }], error: null }),
      calls: chamadas,
    }),
  };
});
vi.mock("@/hooks/use-toast", () => ({ toast: aviso }));
vi.mock("@/hooks/useOrganizations", () => ({
  useActiveOrganization: () => ({ activeOrgId: "org-1" }),
}));

import { useICPConfig } from "../useICPConfig";
import { setActiveOrgId } from "@/integrations/supabase/withOrg";

function abrirAba() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return renderHook(() => useICPConfig(), {
    wrapper: ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={qc}>{children}</QueryClientProvider>
    ),
  });
}

describe("perfil ideal em duas abas", () => {
  it("o último a salvar grava por cima e recebe a confirmação", async () => {
    setActiveOrgId("org-1");
    const [abaA, abaB] = [abrirAba(), abrirAba()];

    act(() =>
      abaA.result.current.save({
        id: "perfil-1",
        name: "da aba A",
        criteria: [],
      }),
    );
    await waitFor(() => expect(aviso).toHaveBeenCalledTimes(1));
    act(() =>
      abaB.result.current.save({
        id: "perfil-1",
        name: "da aba B",
        criteria: [],
      }),
    );
    await waitFor(() => expect(aviso).toHaveBeenCalledTimes(2));

    const gravacoes = chamadas.filter(
      (c) => c.table === "ipc_config" && c.method === "update",
    );
    expect(gravacoes.map((c) => (c.args[0] as { name: string }).name)).toEqual([
      "da aba A",
      "da aba B",
    ]);
    // Nenhum filtro por versão: só o id e a organização.
    const colunas = new Set(
      chamadas
        .filter((c) => c.table === "ipc_config" && c.method === "eq")
        .map((c) => c.args[0]),
    );
    expect([...colunas].sort()).toEqual(["id", "organization_id"]);
    expect(aviso).toHaveBeenLastCalledWith(
      expect.objectContaining({ title: "IPC salvo!" }),
    );
  });
});
