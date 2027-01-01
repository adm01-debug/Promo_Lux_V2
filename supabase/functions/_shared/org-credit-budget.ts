// _shared/org-credit-budget.ts
//
// Etapa 151 (achado G18-2): portão de teto de gasto por organização nas
// integrações pagas.
//
// A decisão vive no banco (`public.check_org_credit_budget`, migration
// 20261202080000). Aqui fica só a leitura da resposta e a regra de recusa,
// extraída para teste unitário — convenção do projeto: edge function testa o
// que vive em `_shared/`.
//
// Regra de ouro, e o motivo desta função existir: **teto que falha abrindo não
// é teto**. Quando a RPC não responde, ou responde algo que não é uma decisão,
// a chamada paga é RECUSADA. É o oposto do que `_shared/api-rate-limit.ts`
// fazia antes da etapa 038 e do que `lusha-search/index.ts:298-299` ainda faz.

export interface OrgCreditBudgetDecision {
  /** true = pode gastar. Com `available: false` é sempre false. */
  allowed: boolean;
  /** false = a organização não tem teto definido (estado padrão do sistema). */
  configured: boolean;
  monthlyLimit: number | null;
  usedCredits: number | null;
  remainingCredits: number | null;
  /** false quando a RPC não devolveu uma decisão real — fail-closed. */
  available: boolean;
}

const UNAVAILABLE: OrgCreditBudgetDecision = {
  allowed: false,
  configured: false,
  monthlyLimit: null,
  usedCredits: null,
  remainingCredits: null,
  available: false,
};

function asNumber(value: unknown): number | null {
  if (typeof value !== "number" || !Number.isFinite(value)) return null;
  return value;
}

/**
 * Lê a resposta de `check_org_credit_budget`. A RPC devolve `TABLE(...)`, ou
 * seja, um array de uma linha; aceita também o objeto solto para não depender
 * do formato do cliente.
 */
export function parseOrgCreditBudgetDecision(rpcResult: unknown): OrgCreditBudgetDecision {
  if (!rpcResult || typeof rpcResult !== "object") return UNAVAILABLE;
  const hasLength = (rpcResult as { length?: number }).length !== undefined;
  const row = hasLength ? (rpcResult as unknown[])[0] : rpcResult;
  if (!row || typeof row !== "object") return UNAVAILABLE;
  const o = row as Record<string, unknown>;
  if (typeof o.allowed !== "boolean") return UNAVAILABLE;
  // E110: sem teto cadastrado (configured=false) a chamada paga NAO sai.
  // A RPC devolve allowed=true, configured=false no estado padrao; aqui a
  // regra e fechada mesmo que o banco mude de ideia.
  if (o.configured !== true) {
    return {
      allowed: false,
      configured: false,
      monthlyLimit: null,
      usedCredits: asNumber(o.used_credits),
      remainingCredits: null,
      available: true,
    };
  }
  return {
    allowed: o.allowed === true,
    configured: o.configured === true,
    monthlyLimit: asNumber(o.monthly_credit_limit),
    usedCredits: asNumber(o.used_credits),
    remainingCredits: asNumber(o.remaining_credits),
    available: true,
  };
}

/** Cliente mínimo: só a RPC é usada, e só com service_role. */
export interface OrgCreditBudgetClient {
  rpc: (
    fn: string,
    args: Record<string, unknown>,
  ) => PromiseLike<{ data: unknown; error: { message?: string } | null }>;
}

export interface OrgCreditBudgetCheck {
  organizationId: string;
  /** Provedor pago. Hoje só a Lusha tem registro de consumo (etapa 149). */
  provider?: string;
  /** Créditos que a chamada deve consumir. Default 1. */
  units?: number;
}

/**
 * Consulta o teto antes da chamada paga. Qualquer erro de transporte, RPC
 * ausente ou resposta fora de formato devolve `available: false` →
 * `allowed: false`.
 */
export async function checkOrgCreditBudget(
  client: OrgCreditBudgetClient | null,
  check: OrgCreditBudgetCheck,
  onError?: (code: string, detail: string) => void,
): Promise<OrgCreditBudgetDecision> {
  if (!client) {
    onError?.("budget_check_no_client", "sem cliente service_role");
    return UNAVAILABLE;
  }
  if (!check.organizationId) {
    onError?.("budget_check_no_org", "chamada paga sem organização");
    return UNAVAILABLE;
  }
  try {
    const { data, error } = await client.rpc("check_org_credit_budget", {
      _org_id: check.organizationId,
      _provider: check.provider ?? "lusha",
      _units: Math.max(1, Math.trunc(check.units ?? 1)),
    });
    if (error) {
      onError?.("budget_check_failed", error.message ?? "rpc_error");
      return UNAVAILABLE;
    }
    const decision = parseOrgCreditBudgetDecision(data);
    if (!decision.available) {
      onError?.("budget_check_unparseable", "resposta sem decisão");
    }
    return decision;
  } catch (err) {
    onError?.("budget_check_threw", (err as Error).message);
    return UNAVAILABLE;
  }
}

/** Texto para o usuário final. Distingue "sem teto" de "teto estourado". */
export function budgetRefusalMessage(decision: OrgCreditBudgetDecision): string {
  if (!decision.available) {
    return "Não foi possível verificar o teto de gasto da organização. A chamada paga foi recusada por segurança — tente novamente em instantes.";
  }
  if (decision.available && !decision.configured) {
    return "Nenhum teto mensal de credito cadastrado para a organizacao. Um administrador pode definir o teto em Lusha > Consumo de credito.";
  }
  if (decision.configured && decision.monthlyLimit !== null) {
    return `Teto de crédito do mês atingido (${decision.usedCredits ?? 0} de ${decision.monthlyLimit}). Um administrador da organização pode aumentar o teto em Lusha › Consumo de créditos.`;
  }
  return "Chamada paga recusada pelo teto de gasto da organização.";
}

/**
 * Código HTTP da recusa: 402 quando o teto foi atingido (problema de
 * orçamento, o cliente sabe o que fazer) e 503 quando a verificação não
 * respondeu (problema nosso, pode ser repetida).
 */
export function budgetRefusalStatus(decision: OrgCreditBudgetDecision): number {
  // Sem teto cadastrado e problema de configuracao, nao de orcamento esgotado.
  if (!decision.available) return 503;
  return decision.configured ? 402 : 403;
}
