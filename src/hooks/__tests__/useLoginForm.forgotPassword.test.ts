import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";

const resetPasswordForEmail = vi.fn();
const toast = vi.fn();

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: {
      resetPasswordForEmail: (...a: unknown[]) => resetPasswordForEmail(...a),
    },
  },
}));
vi.mock("@/hooks/use-toast", () => ({
  toast: (...a: unknown[]) => toast(...a),
}));
vi.mock("@/hooks/useRateLimit", () => ({
  useRateLimit: () => ({
    checkAndRecord: () => ({ locked: false }),
    isLocked: () => false,
    checkServerRateLimit: async () => ({ allowed: true }),
  }),
}));

import { useLoginForm } from "../useLoginForm";

const evt = { preventDefault: () => {} } as unknown as React.FormEvent;

describe("useLoginForm — Esqueci a senha", () => {
  beforeEach(() => {
    resetPasswordForEmail.mockReset().mockResolvedValue({ error: null });
    toast.mockReset();
  });

  it("bloqueia e-mail inválido sem chamar o Supabase", async () => {
    const { result } = renderHook(() => useLoginForm());
    act(() => result.current.setResetEmail("nao-e-email"));
    await act(() => result.current.handleForgotPassword(evt));
    expect(resetPasswordForEmail).not.toHaveBeenCalled();
    expect(toast).toHaveBeenCalledWith(
      expect.objectContaining({
        title: "Email inválido",
        description: "Formato de email inválido.",
      }),
    );
  });

  it("bloqueia e-mail vazio", async () => {
    const { result } = renderHook(() => useLoginForm());
    await act(() => result.current.handleForgotPassword(evt));
    expect(resetPasswordForEmail).not.toHaveBeenCalled();
    expect(toast).toHaveBeenCalledWith(
      expect.objectContaining({ description: "O email é obrigatório." }),
    );
  });

  it("envia o link com o e-mail aparado", async () => {
    const { result } = renderHook(() => useLoginForm());
    act(() => result.current.setResetEmail("  ana@empresa.com.br "));
    await act(() => result.current.handleForgotPassword(evt));
    expect(resetPasswordForEmail).toHaveBeenCalledWith(
      "ana@empresa.com.br",
      expect.any(Object),
    );
  });
});
