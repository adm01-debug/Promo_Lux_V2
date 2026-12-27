import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";

const h = vi.hoisted(() => {
  const state = { rpcError: null as string | null };
  const chain: Record<string, unknown> = {};
  chain.select = () => chain;
  chain.eq = () => chain;
  chain.maybeSingle = () =>
    Promise.resolve({ data: { id: "flag-1", is_enabled: false }, error: null });
  return { state, chain, rpc: vi.fn() };
});

const toastSuccess = vi.hoisted(() => vi.fn());
const toastError = vi.hoisted(() => vi.fn());

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: () => h.chain,
    rpc: (...args: unknown[]) => h.rpc(...args),
  },
}));
vi.mock("@tanstack/react-query", () => ({
  useQueryClient: () => ({ invalidateQueries: vi.fn() }),
}));
// E047: o componente fala com `@/lib/aviso`, que encaminha para o sonner.
vi.mock("@/lib/aviso", () => ({
  toast: { success: toastSuccess, error: toastError },
}));

import { PlacesApiNewToggle } from "../PlacesApiNewToggle";

describe("PlacesApiNewToggle", () => {
  beforeEach(() => {
    h.state.rpcError = null;
    h.rpc.mockReset();
    h.rpc.mockImplementation(() =>
      Promise.resolve(
        h.state.rpcError
          ? { data: null, error: { message: h.state.rpcError } }
          : { data: {}, error: null },
      ),
    );
    toastSuccess.mockClear();
    toastError.mockClear();
  });

  it("grava pela RPC set_places_api_new_flag, nao por UPDATE direto na tabela", async () => {
    render(<PlacesApiNewToggle />);
    const sw = await screen.findByRole("switch", {
      name: /Alternar Places API \(New\)/i,
    });
    await waitFor(() => expect(sw).not.toBeDisabled());

    fireEvent.click(sw);

    await waitFor(() =>
      expect(toastSuccess).toHaveBeenCalledWith("Places API (New) ativada"),
    );
    expect(h.rpc).toHaveBeenCalledWith("set_places_api_new_flag", {
      _enabled: true,
    });
    expect(screen.getByText("ativa")).toBeInTheDocument();
  });

  it("mostra o erro da RPC em vez de mentir sucesso", async () => {
    h.state.rpcError = "forbidden";
    h.rpc.mockImplementation(() =>
      Promise.resolve({ data: null, error: { message: "forbidden" } }),
    );
    render(<PlacesApiNewToggle />);
    const sw = await screen.findByRole("switch", {
      name: /Alternar Places API \(New\)/i,
    });
    await waitFor(() => expect(sw).not.toBeDisabled());

    fireEvent.click(sw);

    await waitFor(() =>
      expect(toastError).toHaveBeenCalledWith("Falha: forbidden"),
    );
    expect(toastSuccess).not.toHaveBeenCalled();
    expect(screen.getByText("desativada")).toBeInTheDocument();
  });
});
