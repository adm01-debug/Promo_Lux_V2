import type { ReactNode } from "react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, waitFor, act } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

const rpc = vi.hoisted(() => vi.fn());

vi.mock("@/integrations/supabase/client", () => ({ supabase: { rpc } }));

const { usePapeisGlobais } = await import("../usePapeisGlobais");

const envolver = () => {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={qc}>{children}</QueryClientProvider>
  );
};

beforeEach(() => rpc.mockReset());

describe("usePapeisGlobais (A-112)", () => {
  it("lista os papeis pela RPC de administrador", async () => {
    rpc.mockResolvedValue({
      data: [
        { user_id: "u1", email: "admin@teste.com", roles: ["admin"] },
        { user_id: "u2", email: "membro@teste.com", roles: ["sdr", "viewer"] },
      ],
      error: null,
    });

    const { result } = renderHook(() => usePapeisGlobais(), { wrapper: envolver() });

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(rpc).toHaveBeenCalledWith("admin_listar_papeis_globais");
    expect(result.current.usuarios).toHaveLength(2);
    expect(result.current.usuarios[1].roles).toEqual(["sdr", "viewer"]);
  });

  it("grava a concessao com user_id e papel", async () => {
    rpc.mockResolvedValue({ data: [], error: null });
    const { result } = renderHook(() => usePapeisGlobais(), { wrapper: envolver() });
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    rpc.mockResolvedValue({ data: { granted: true }, error: null });
    await act(async () => {
      await result.current.conceder({ userId: "u9", papel: "manager" });
    });

    expect(rpc).toHaveBeenCalledWith("admin_conceder_papel_global", {
      p_user_id: "u9",
      p_role: "manager",
    });
  });

  it("propaga a recusa do banco ao revogar (ultimo administrador)", async () => {
    rpc.mockResolvedValue({ data: [], error: null });
    const { result } = renderHook(() => usePapeisGlobais(), { wrapper: envolver() });
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    rpc.mockResolvedValue({
      data: null,
      error: { message: "a plataforma ficaria sem administrador" },
    });

    await expect(
      result.current.revogar({ userId: "u1", papel: "admin" }),
    ).rejects.toMatchObject({ message: "a plataforma ficaria sem administrador" });
  });

  it("nao consulta nada quando a tela esta desabilitada", async () => {
    renderHook(() => usePapeisGlobais(false), { wrapper: envolver() });
    await waitFor(() => expect(rpc).not.toHaveBeenCalled());
  });
});
