import type { ReactNode } from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor, act } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

const rpc = vi.hoisted(() => vi.fn());
const limit = vi.hoisted(() => vi.fn());

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    rpc,
    from: () => ({
      select: () => ({ order: () => ({ limit }) }),
    }),
  },
}));

const { useNovidadesAdmin } = await import("../useNovidadesAdmin");

const envolver = () => {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={qc}>{children}</QueryClientProvider>
  );
};

beforeEach(() => {
  rpc.mockReset();
  limit.mockReset();
  limit.mockResolvedValue({ data: [], error: null });
});

describe("useNovidadesAdmin (A-112)", () => {
  it("grava pela RPC de administrador, nao por insert direto", async () => {
    const { result } = renderHook(() => useNovidadesAdmin(), { wrapper: envolver() });
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    rpc.mockResolvedValue({ data: {}, error: null });
    await act(async () => {
      await result.current.salvar({
        slug: "mapa",
        title: "Mapa",
        body: "corpo",
        category: "feature",
        version: "2.1.0",
        published_at: null,
      });
    });

    expect(rpc).toHaveBeenCalledWith("admin_salvar_novidade", {
      p_slug: "mapa",
      p_title: "Mapa",
      p_body: "corpo",
      p_category: "feature",
      p_version: "2.1.0",
      p_published_at: null,
    });
  });

  it("apaga pelo id e propaga a recusa do banco", async () => {
    const { result } = renderHook(() => useNovidadesAdmin(), { wrapper: envolver() });
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    rpc.mockResolvedValue({
      data: null,
      error: { message: "somente administrador da plataforma" },
    });

    await expect(result.current.apagar("id-1")).rejects.toMatchObject({
      message: "somente administrador da plataforma",
    });
    expect(rpc).toHaveBeenCalledWith("admin_apagar_novidade", { p_id: "id-1" });
  });

  it("lista as novidades ja publicadas", async () => {
    limit.mockResolvedValue({
      data: [
        {
          id: "1",
          slug: "mapa",
          title: "Mapa",
          body: "",
          category: "feature",
          version: null,
          published_at: "2026-12-01T00:00:00Z",
        },
      ],
      error: null,
    });

    const { result } = renderHook(() => useNovidadesAdmin(), { wrapper: envolver() });
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.novidades[0].slug).toBe("mapa");
  });
});
