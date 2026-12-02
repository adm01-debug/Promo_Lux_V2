import { useEffect, useState, ReactNode, useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { User, Session } from "@supabase/supabase-js";
import { AuthContext } from "./auth-context";
import { clearActiveOrgId } from "@/integrations/supabase/withOrg";
import {
  ADMIN_MFA_POLICY_OFF,
  adminMfaEnrollmentRequired,
  hasVerifiedTotpFactor,
  parseAdminMfaPolicy,
} from "@/lib/mfa-policy";

/**
 * Usuário com fator TOTP verificado é obrigado a elevar a sessão a AAL2
 * antes de acessar o app. Retorna { mfaRequired } sem disparar erro quando
 * não há sessão.
 */
async function computeMfaRequired(): Promise<boolean> {
  try {
    const { data, error } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    if (error || !data) return false;
    const { currentLevel, nextLevel } = data;
    return nextLevel === "aal2" && currentLevel !== "aal2";
  } catch {
    return false;
  }
}

/**
 * Etapa 153: administrador precisa TER um fator cadastrado, não só usar o que
 * já tem. A política vive no banco e entra desligada; erro de rede devolve
 * false para não trancar ninguém fora do sistema por um soluço.
 */
async function computeMfaEnrollmentRequired(): Promise<boolean> {
  try {
    const [policyResult, factorsResult] = await Promise.all([
      supabase.rpc("admin_mfa_policy"),
      supabase.auth.mfa.listFactors(),
    ]);
    const policy = policyResult.error ? ADMIN_MFA_POLICY_OFF : parseAdminMfaPolicy(policyResult.data);
    if (!policy.enforced || !policy.isAdmin) return false;
    const factors = factorsResult.error ? [] : factorsResult.data?.all ?? [];
    return adminMfaEnrollmentRequired({
      policy,
      hasVerifiedFactor: hasVerifiedTotpFactor(factors),
    });
  } catch {
    return false;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const queryClient = useQueryClient();
  // true = senha confirmada, falta o codigo do autenticador (AAL1 -> AAL2).
  const [mfaRequired, setMfaRequired] = useState(false);
  // true = admin com a politica de MFA ligada e nenhum fator cadastrado.
  const [mfaEnrollmentRequired, setMfaEnrollmentRequired] = useState(false);

  useEffect(() => {
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      setSession(session);
      setUser(session?.user ?? null);
      if (event === "SIGNED_IN") {
        // A lib ja salvou a sessao AAL1; so liberamos a UI quando o nivel de
        // garantia e conhecido (evita tela piscando o dashboard no meio).
        setMfaRequired(await computeMfaRequired());
        setMfaEnrollmentRequired(await computeMfaEnrollmentRequired());
        setLoading(false);
      } else if (event === "MFA_CHALLENGE_VERIFIED") {
        // Codigo verificado; a sessao chegou elevada a AAL2.
        setMfaRequired(false);
        setMfaEnrollmentRequired(false);
        setLoading(false);
      } else {
        if (!session) setMfaEnrollmentRequired(false);
        setLoading(false);
      }
    });

    supabase.auth.getSession().then(async ({ data: { session } }) => {
      setSession(session);
      setUser(session?.user ?? null);
      if (session) {
        setMfaRequired(await computeMfaRequired());
        setMfaEnrollmentRequired(await computeMfaEnrollmentRequired());
        setLoading(false);
      } else {
        setLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const signOut = useCallback(async () => {
    // Limpa o cache do React Query e a org ativa ANTES do signOut real: em
    // navegador compartilhado, sem isso, o próximo login (outro usuário, ou
    // até o mesmo usuário noutra conta) reaproveitava dados cacheados
    // (["companies-list"], ["deals",...], etc.) e a org ativa em memória/
    // localStorage do usuário anterior até as queries refazerem — uma
    // janela real de vazamento de dados entre contas na mesma máquina.
    clearActiveOrgId();
    queryClient.clear();
    setMfaRequired(false);
    setMfaEnrollmentRequired(false);
    await supabase.auth.signOut();
  }, [queryClient]);

  // Chamada pelo portao de cadastro depois que o fator e verificado.
  const refreshMfaEnrollment = useCallback(async () => {
    setMfaEnrollmentRequired(await computeMfaEnrollmentRequired());
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        loading,
        mfaRequired,
        setMfaRequired,
        mfaEnrollmentRequired,
        refreshMfaEnrollment,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
