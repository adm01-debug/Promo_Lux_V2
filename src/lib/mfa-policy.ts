/**
 * Política de segundo fator para administradores (etapa 153, achado G7-2).
 *
 * `docs/LGPD.md` afirmava "MFA obrigatória para administradores", mas o cálculo
 * do `AuthContext` só exigia o código de quem JÁ tinha um fator cadastrado
 * (`nextLevel === "aal2"`): o papel do usuário não entrava na conta, e nada
 * obrigava um administrador a cadastrar nada.
 *
 * A decisão agora vem do banco (`public.admin_mfa_policy`, migration
 * 20261202082000) e a regra de bloqueio é esta função pura. A política entra
 * DESLIGADA: enquanto a flag `require_admin_mfa` estiver desligada,
 * `adminMfaEnrollmentRequired` devolve false para todo mundo e nada muda —
 * ligar e desligar é um interruptor no banco, que é o caminho de recuperação
 * para o administrador que perder o dispositivo.
 */

export interface AdminMfaPolicy {
  /** A obrigatoriedade está ligada (feature flag `require_admin_mfa`). */
  enforced: boolean;
  /** O usuário tem papel admin na plataforma ou em alguma organização. */
  isAdmin: boolean;
}

/** Mesmo aviso no portão de cadastro e na recusa do banco (E011). */
export const AVISO_MFA_ADMIN =
  "Sua conta tem papel de administrador. A política de segurança da organização exige autenticação em duas etapas antes de liberar o sistema. Cadastre um aplicativo autenticador para continuar.";

export const ADMIN_MFA_POLICY_OFF: AdminMfaPolicy = { enforced: false, isAdmin: false };

/**
 * Lê o jsonb da RPC. Resposta ausente ou fora de formato é tratada como
 * política desligada: trancar o administrador fora do próprio sistema por
 * causa de um soluço de rede é pior do que uma sessão sem segundo fator, e o
 * risco do achado é coberto na próxima carga bem-sucedida.
 */
export function parseAdminMfaPolicy(payload: unknown): AdminMfaPolicy {
  if (!payload || typeof payload !== "object") return ADMIN_MFA_POLICY_OFF;
  const o = payload as Record<string, unknown>;
  return {
    enforced: o.enforced === true,
    isAdmin: o.is_admin === true,
  };
}

export interface MfaFactorLike {
  status?: string | null;
  factor_type?: string | null;
}

/** Fator TOTP já verificado = o administrador cumpriu a exigência. */
export function hasVerifiedTotpFactor(factors: readonly MfaFactorLike[] | null | undefined): boolean {
  if (!factors || factors.length === 0) return false;
  return factors.some(
    (f) => f?.status === "verified" && (f.factor_type ?? "totp") === "totp",
  );
}

/**
 * Exige o cadastro antes de liberar o app: política ligada + papel admin +
 * nenhum fator verificado.
 */
export function adminMfaEnrollmentRequired(input: {
  policy: AdminMfaPolicy;
  hasVerifiedFactor: boolean;
}): boolean {
  return input.policy.enforced && input.policy.isAdmin && !input.hasVerifiedFactor;
}

/**
 * H3 — política de segundo fator POR ORGANIZAÇÃO.
 *
 * A política global (`require_admin_mfa`) só alcança quem tem papel de admin.
 * O cliente enterprise quer decidir sozinho que *todos* os membros da sua
 * organização precisam de TOTP. A decisão vive em `organizations.mfa_required`
 * e chega pelo RPC `org_mfa_policy`, sempre desligada por padrão.
 */
export interface OrgMfaPolicy {
  /** A organização ligou a exigência de segundo fator. */
  enforced: boolean;
  /** O usuário é membro da organização consultada. */
  isMember: boolean;
}

export const ORG_MFA_POLICY_OFF: OrgMfaPolicy = { enforced: false, isMember: false };

export function parseOrgMfaPolicy(payload: unknown): OrgMfaPolicy {
  if (!payload || typeof payload !== "object") return ORG_MFA_POLICY_OFF;
  const o = payload as Record<string, unknown>;
  return {
    enforced: o.enforced === true,
    isMember: o.is_member === true,
  };
}

/**
 * Exige o cadastro do fator para qualquer membro da organização que ligou a
 * política. Mesmo critério tolerante do modo admin: resposta ausente ou em
 * formato inesperado libera o acesso, porque trancar o cliente fora por um
 * soluço de rede é pior do que uma sessão sem segundo fator.
 */
export function orgMfaEnrollmentRequired(input: {
  policy: OrgMfaPolicy;
  hasVerifiedFactor: boolean;
}): boolean {
  return input.policy.enforced && input.policy.isMember && !input.hasVerifiedFactor;
}
