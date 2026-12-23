import { describe, it, expect, vi, beforeEach } from "vitest";
import { act, renderHook, waitFor } from "@testing-library/react";

const invoke = vi.hoisted(() => vi.fn());
vi.mock("@/integrations/supabase/client", () => ({ supabase: { functions: { invoke } } }));

import { useRateLimit } from "../useRateLimit";

/** AU13: só o login por senha pede registro; cadastro e recuperação não. */
describe("checkServerRateLimit", () => {
  beforeEach(() => {
    invoke.mockReset();
    invoke.mockResolvedValue({ data: { locked: false }, error: null });
  });

  it("envia purpose quando é login", async () => {
    const { result } = renderHook(() => useRateLimit("login"));
    await result.current.checkServerRateLimit("a@b.com", "login");
    expect(invoke).toHaveBeenCalledWith("auth-rate-limit", {
      body: { identifier: "a@b.com", purpose: "login" },
    });
  });

  it("não envia purpose nos demais usos", async () => {
    const { result } = renderHook(() => useRateLimit("login"));
    await result.current.checkServerRateLimit("a@b.com");
    expect(invoke).toHaveBeenCalledWith("auth-rate-limit", { body: { identifier: "a@b.com" } });
  });

  it("respeita o bloqueio que já valia (429), em vez de deixar passar", async () => {
    const context = new Response(JSON.stringify({ locked: true, remainingSec: 420 }), { status: 429 });
    invoke.mockResolvedValue({ data: null, error: Object.assign(new Error("non-2xx"), { context }) });
    const { result } = renderHook(() => useRateLimit("login"));
    let bloqueado = false;
    await act(async () => {
      bloqueado = await result.current.checkServerRateLimit("a@b.com", "login");
    });
    expect(bloqueado).toBe(true);
    await waitFor(() => expect(result.current.remainingSec).toBe(420));
  });

  it("continua deixando entrar se a function cair (500 ou rede)", async () => {
    const { result } = renderHook(() => useRateLimit("login"));
    const cai = (context?: Response) => ({ data: null, error: Object.assign(new Error("x"), { context }) });
    invoke.mockResolvedValue(cai(new Response("{}", { status: 500 })));
    expect(await result.current.checkServerRateLimit("a@b.com")).toBe(false);
    invoke.mockResolvedValue(cai());
    expect(await result.current.checkServerRateLimit("a@b.com")).toBe(false);
  });
});
