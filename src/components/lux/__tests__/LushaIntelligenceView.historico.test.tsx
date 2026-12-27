import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { LushaIntelligenceView } from "../LushaIntelligenceView";

// A-183 / E053: a linha do histórico nasce com a empresa ativa. Sem isso ela
// não aparece para ninguém, porque a leitura é filtrada pela empresa.

const gravadas = vi.hoisted(() => [] as Array<[string, unknown]>);

vi.mock("@/integrations/supabase/client", () => {
  // Qualquer encadeamento do cliente responde vazio; só o insert é registrado.
  const consulta = (tabela: string): unknown => {
    const alvo: unknown = new Proxy(() => {}, {
      get: (_, prop) => {
        if (prop === "then")
          return (ok: (r: unknown) => unknown) => ok({ data: [], error: null });
        return (arg: unknown) => {
          if (prop === "insert") gravadas.push([tabela, arg]);
          return alvo;
        };
      },
    });
    return alvo;
  };
  const canal = { on: () => canal, subscribe: () => canal };
  return {
    supabase: {
      from: consulta,
      rpc: () => consulta("rpc"),
      channel: () => canal,
      removeChannel: vi.fn(),
      functions: { invoke: () => new Promise(() => {}) },
      auth: {
        getUser: async () => ({ data: { user: { id: "user-1" } } }),
        getSession: async () => ({ data: { session: null } }),
      },
    },
  };
});

vi.mock("@/contexts/active-org-context", () => ({
  useActiveOrganization: () => ({ activeOrgId: "org-1" }),
}));

describe("LushaIntelligenceView: histórico de busca (A-183)", () => {
  it("grava a empresa ativa junto da busca", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => new Promise(() => {})),
    );
    render(
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter>
          <LushaIntelligenceView />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    const campo = screen.getByPlaceholderText("Ex: natura.com.br");
    fireEvent.change(campo, { target: { value: "natura.com.br" } });
    fireEvent.keyDown(campo, { key: "Enter" });

    await waitFor(() =>
      expect(gravadas).toContainEqual([
        "lusha_dm_search_history",
        expect.objectContaining({
          organization_id: "org-1",
          domain: "natura.com.br",
        }),
      ]),
    );
  });
});
