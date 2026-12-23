import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";

const signInWithPassword = vi.fn();
const signUp = vi.fn();
const resetPasswordForEmail = vi.fn();
const checkServerRateLimit = vi.fn();
const toast = vi.fn();

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: {
      signInWithPassword: (...a: unknown[]) => signInWithPassword(...a),
      signUp: (...a: unknown[]) => signUp(...a),
      resetPasswordForEmail: (...a: unknown[]) => resetPasswordForEmail(...a),
    },
  },
}));
vi.mock("@/hooks/use-toast", () => ({ toast: (...a: unknown[]) => toast(...a) }));
vi.mock("@/hooks/useRateLimit", () => ({
  useRateLimit: () => ({
    checkAndRecord: () => ({ locked: false }),
    isLocked: () => ({ locked: false, remainingSec: 0 }),
    checkServerRateLimit: (...a: unknown[]) => checkServerRateLimit(...a),
  }),
}));

import { useLoginForm } from "../useLoginForm";

const evt = { preventDefault: () => {} } as unknown as React.FormEvent;
const SENHA = "Senha-Forte-123!";

function abrir() {
  const r = renderHook(() => useLoginForm());
  act(() => {
    r.result.current.setEmail("ana@empresa.com.br");
    r.result.current.setPassword(SENHA);
    r.result.current.setResetEmail("ana@empresa.com.br");
  });
  return r.result;
}

describe("useLoginForm — verificação antirrobô (A-021)", () => {
  beforeEach(() => {
    signInWithPassword.mockReset().mockResolvedValue({ error: null });
    signUp.mockReset().mockResolvedValue({ error: null });
    resetPasswordForEmail.mockReset().mockResolvedValue({ error: null });
    checkServerRateLimit.mockReset().mockResolvedValue(false);
    toast.mockReset();
  });
  afterEach(() => vi.unstubAllEnvs());

  it("sem chave configurada, o login segue como antes", async () => {
    const form = abrir();
    expect(form.current.captchaSiteKey).toBeNull();
    await act(() => form.current.handleEmailLogin(evt));
    expect(signInWithPassword).toHaveBeenCalledWith({
      email: "ana@empresa.com.br",
      password: SENHA,
      options: {},
    });
  });

  it("com chave e sem comprovante, não envia nem gasta tentativa", async () => {
    vi.stubEnv("VITE_TURNSTILE_SITE_KEY", "chave-do-site");
    const form = abrir();
    await act(() => form.current.handleEmailLogin(evt));
    await act(() => form.current.handleEmailSignup(evt));
    await act(() => form.current.handleForgotPassword(evt));
    expect(checkServerRateLimit).not.toHaveBeenCalled();
    expect(signInWithPassword).not.toHaveBeenCalled();
    expect(signUp).not.toHaveBeenCalled();
    expect(resetPasswordForEmail).not.toHaveBeenCalled();
    expect(toast).toHaveBeenCalledTimes(3);
  });

  it.each([
    ["login", "handleEmailLogin", signInWithPassword, 0],
    ["cadastro", "handleEmailSignup", signUp, 0],
    ["esqueci a senha", "handleForgotPassword", resetPasswordForEmail, 1],
  ] as const)("%s envia o comprovante e pede outro", async (_n, acao, chamada, arg) => {
    vi.stubEnv("VITE_TURNSTILE_SITE_KEY", "chave-do-site");
    const form = abrir();
    act(() => form.current.setCaptchaToken("tk-1"));
    await act(() => form.current[acao](evt));
    const enviado = chamada.mock.calls[0][arg];
    expect((enviado.options ?? enviado).captchaToken).toBe("tk-1");
    expect(form.current.captchaRodada).toBe(1);

    await act(() => form.current[acao](evt));
    expect(chamada).toHaveBeenCalledTimes(1);
  });

  it("explica em português quando o serviço recusa o comprovante", async () => {
    vi.stubEnv("VITE_TURNSTILE_SITE_KEY", "chave-do-site");
    signInWithPassword.mockResolvedValue({
      error: { code: "captcha_failed", message: "captcha protection: request disallowed" },
    });
    const form = abrir();
    act(() => form.current.setCaptchaToken("tk-1"));
    await act(() => form.current.handleEmailLogin(evt));
    expect(toast).toHaveBeenCalledWith(
      expect.objectContaining({ description: expect.stringContaining("verificação de segurança") }),
    );
  });
});
