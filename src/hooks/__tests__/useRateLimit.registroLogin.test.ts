import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook } from "@testing-library/react";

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
});
