import { useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useRateLimit } from "@/hooks/useRateLimit";
import { toast } from "@/hooks/use-toast";
import { chaveTurnstile } from "@/lib/turnstile";
import { loginGoogleHabilitado } from "@/lib/google-auth";
import { loginSchema, resetEmailSchema, signupSchema } from "@/lib/schemas/auth";
/**
 * Destino pós-autenticação. Quando o usuário chega ao login vindo da tela de
 * consentimento OAuth (`/login?next=/.lovable/oauth/consent?...`), TODOS os
 * métodos precisam devolvê-lo àquela URL — inclusive o round-trip do Google.
 * Sem isso o cliente MCP cai na home e a conexão falha silenciosamente.
 * O valor é validado como caminho relativo same-origin (anti open redirect).
 */
function postAuthRedirect(): string {
  const raw = new URLSearchParams(window.location.search).get("next");
  if (raw && raw.startsWith("/") && !raw.startsWith("//")) {
    return `${window.location.origin}${raw}`;
  }
  return window.location.origin;
}

export function useLoginForm() {
  const { checkAndRecord, isLocked, checkServerRateLimit } = useRateLimit("login", { maxAttempts: 5, windowMs: 60_000, lockoutMs: 300_000 });
  const [lockMsg, setLockMsg] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [authTab, setAuthTab] = useState<"login" | "signup">("login");
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const [googleLoading, setGoogleLoading] = useState(false);
  const googleHabilitado = loginGoogleHabilitado();
  const [shakeError, setShakeError] = useState(false);
  const [showConfetti, setShowConfetti] = useState(false);

  // A-021: comprovante antirrobô exigido pelo próprio serviço de login.
  const captchaSiteKey = chaveTurnstile();
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [captchaRodada, setCaptchaRodada] = useState(0);

  /** Vem antes de `guardRate`: esperar a verificação não gasta tentativa. */
  const semComprovante = () => {
    if (!captchaSiteKey || captchaToken) return false;
    toast({
      title: "Verificação de segurança em andamento",
      description: "Aguarde alguns segundos e tente de novo.",
      variant: "destructive",
    });
    return true;
  };
  const opcaoCaptcha = captchaToken ? { captchaToken } : {};
  /** O comprovante vale uma vez só: pede outro depois de cada envio. */
  const renovarComprovante = () => {
    if (!captchaSiteKey) return;
    setCaptchaToken(null);
    setCaptchaRodada((n) => n + 1);
  };
  const mensagemDeErro = (error: { message: string; code?: string }) =>
    error.code === "captcha_failed"
      ? "A verificação de segurança não foi aceita. Aguarde alguns segundos e tente de novo."
      : error.message;

  const triggerShake = useCallback(() => {
    setShakeError(true);
    setTimeout(() => setShakeError(false), 500);
  }, []);

  const locked = isLocked();

  const guardRate = async (purpose?: "login") => {
    // 1. Check local storage first (instant)
    const status = checkAndRecord();
    if (status.locked) {
      const msg = `Muitas tentativas. Tente novamente em ${status.remainingSec}s.`;
      setLockMsg(msg);
      toast({ title: "Acesso bloqueado", description: msg, variant: "destructive" });
      return true;
    }

    // 2. Check server-side for stronger enforcement
    if (email) {
      const isServerLocked = await checkServerRateLimit(email, purpose);
      if (isServerLocked) {
        const msg = "Acesso temporariamente bloqueado por segurança (servidor).";
        setLockMsg(msg);
        toast({ title: "Segurança: Bloqueio Ativo", description: msg, variant: "destructive" });
        return true;
      }
    }

    setLockMsg(null);
    return false;
  };

  /**
   * O botão ia para `/~oauth/initiate` DESTA origem — o broker OAuth do ambiente
   * Lovable, que em produção devolve o HTML da SPA (medido em 2026-12-07) e por
   * isso nunca completava o login. O Google é provider do próprio projeto
   * Supabase (`auth.identities` com `provider = 'google'`), então o caminho
   * direto dispensa o broker morto. A mensagem é trocada por uma legível:
   * provider desligado no painel do Supabase não é erro do usuário.
   */
  const handleGoogleLogin = async () => {
    if (await guardRate()) return;
    setGoogleLoading(true);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: postAuthRedirect() },
    });
    if (error) {
      setGoogleLoading(false);
      const desligado = /not enabled|unsupported provider/i.test(error.message);
      toast({
        title: "Erro no login",
        description: desligado
          ? "Login com Google não está habilitado neste ambiente. Entre com e-mail e senha."
          : error.message,
        variant: "destructive",
      });
    }
  };

  const handleEmailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (semComprovante()) return;
    if (await guardRate("login")) return;

    const result = loginSchema.safeParse({ email, password });
    if (!result.success) {
      triggerShake();
      toast({ title: "Dados inválidos", description: result.error.issues[0].message, variant: "destructive" });
      return;
    }

    setIsSubmitting(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: result.data.email,
        password: result.data.password,
        options: opcaoCaptcha,
      });
      if (error) {
        triggerShake();
        toast({ title: "Erro no login", description: mensagemDeErro(error), variant: "destructive" });
        return;
      }
      setShowConfetti(true);
      toast({ title: "Bem-vindo de volta! 🎉", description: "Login realizado com sucesso." });
    } finally {
      renovarComprovante();
      setIsSubmitting(false);
    }
  };

  const handleEmailSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (semComprovante()) return;
    if (await guardRate()) return;

    const result = signupSchema.safeParse({ email, password });
    if (!result.success) {
      triggerShake();
      toast({ title: "Dados inválidos", description: result.error.issues[0].message, variant: "destructive" });
      return;
    }

    setIsSubmitting(true);
    try {
      const { error } = await supabase.auth.signUp({
        email: result.data.email,
        password: result.data.password,
        options: { emailRedirectTo: postAuthRedirect(), ...opcaoCaptcha },
      });
      if (error) {
        triggerShake();
        toast({ title: "Erro no cadastro", description: mensagemDeErro(error), variant: "destructive" });
      } else {
        toast({
          title: "Verifique seu email ✉️",
          description: "Enviamos um link de confirmação para " + result.data.email,
        });
        setAuthTab("login");
        setPassword("");
      }
    } finally {
      renovarComprovante();
      setIsSubmitting(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (semComprovante()) return;
    if (await guardRate()) return;
    const parsed = resetEmailSchema.safeParse({ email: resetEmail });
    if (!parsed.success) {
      toast({ title: "Email inválido", description: parsed.error.issues[0].message, variant: "destructive" });
      return;
    }
    const trimmed = parsed.data.email;

    setIsSubmitting(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(trimmed, {
        redirectTo: `${window.location.origin}/reset-password`,
        ...opcaoCaptcha,
      });
      if (error) {
        toast({ title: "Erro", description: mensagemDeErro(error), variant: "destructive" });
      } else {
        toast({
          title: "Email enviado ✉️",
          description: "Verifique sua caixa de entrada para redefinir a senha.",
        });
        setShowForgotPassword(false);
        setResetEmail("");
      }
    } finally {
      renovarComprovante();
      setIsSubmitting(false);
    }
  };

  const rateLimitMsg = lockMsg || (locked.locked ? `Bloqueado. Tente em ${locked.remainingSec}s.` : null);

  return {
    email, setEmail,
    password, setPassword,
    isSubmitting,
    authTab, setAuthTab,
    showForgotPassword, setShowForgotPassword,
    resetEmail, setResetEmail,
    googleLoading,
    googleHabilitado,
    locked,
    rateLimitMsg,
    shakeError,
    showConfetti, setShowConfetti,
    handleGoogleLogin,
    handleEmailLogin,
    handleEmailSignup,
    handleForgotPassword,
    captchaSiteKey,
    captchaRodada,
    setCaptchaToken,
  };
}
