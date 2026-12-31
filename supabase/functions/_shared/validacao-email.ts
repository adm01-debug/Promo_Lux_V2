// Conferencia de e-mail sem custo (decisao D20: nada de servico pago).
//
// Extraido de `email-verify/index.ts` para que quem recebe um e-mail novo —
// como `oracle-enrich-contact` ao gravar o e-mail enriquecido — possa deixar
// o veredito em `lusha_contacts.email_validation_status` no mesmo momento.
//
// So formato + DNS (MX) + filtros estaticos (dominio descartavel, conta de
// papel). Nada de SMTP: a decisao D20 manda o caminho sem custo, e a sondagem
// de caixa fica de fora. O veredito nunca sobe para `inexistente` aqui — esse
// estado so nasce da recusa SMTP (`email-verify`); esta checagem devolve
// `valido` ou `invalido`.
//
// `null` (nunca verificado) nao e reprovacao: a campanha nao bloqueia contato
// com status nulo.

import { isBlockedLookupDomain, usableMx } from "./dns-guard.ts";
import {
  DISPOSABLE_DOMAINS,
  ROLE_ACCOUNTS,
} from "./lista-emails-bloqueados.ts";

/** Veredito gravado em `lusha_contacts.email_validation_status` (CHECK da tabela). */
export type StatusValidacaoEmail = "valido" | "invalido" | "inexistente";

export interface ChecagemEmail {
  email: string;
  valid: boolean;
  score: number;
  issues: string[];
  checks: {
    format: boolean;
    domain_exists: boolean;
    has_mx: boolean;
    not_disposable: boolean;
    not_role_account: boolean;
  };
  domain_info?: { mx_records: string[]; has_a_record: boolean };
}

/** Resolve os servidores MX utilizaveis de um dominio (strings sem ponto final). */
export type ResolverMx = (dominio: string) => Promise<string[]>;

/** Ha registro A ou AAAA? Em runtime sem `Deno.resolveDns` (vitest), assume ausencia. */
async function possuiRegistroDeEndereco(dominio: string): Promise<boolean> {
  if (typeof Deno === "undefined" || typeof Deno.resolveDns !== "function")
    return false;
  const [a, aaaa] = await Promise.all([
    Deno.resolveDns(dominio, "A").catch(() => []),
    Deno.resolveDns(dominio, "AAAA").catch(() => []),
  ]);
  return a.length > 0 || aaaa.length > 0;
}

export async function mxDoDominio(dominio: string): Promise<string[]> {
  const mx = await Deno.resolveDns(dominio, "MX").catch(
    () => [] as Deno.MxRecord[],
  );
  return usableMx(mx).map((exchange) => exchange.replace(/\.$/, ""));
}

/**
 * Checagem de formato + MX. `resolverMx` e injetavel para teste.
 * Dentro do Supabase, `Deno.resolveDns` e a implementacao padrao.
 */
export async function checarEmailSemCusto(
  email: string,
  resolverMx: ResolverMx = mxDoDominio,
): Promise<ChecagemEmail> {
  const issues: string[] = [];
  const checks = {
    format: true,
    domain_exists: false,
    has_mx: false,
    not_disposable: false,
    not_role_account: false,
  };

  const limpo = email.trim().toLowerCase();
  const partes = limpo.split("@");
  if (
    partes.length !== 2 ||
    !partes[0] ||
    !partes[1] ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(limpo)
  ) {
    checks.format = false;
    issues.push("Formato de email invalido");
    return { email: limpo, valid: false, score: 0, issues, checks };
  }
  const [localPart, dominio] = partes;

  checks.not_role_account = !ROLE_ACCOUNTS.has(localPart);
  if (!checks.not_role_account)
    issues.push(`Conta de papel detectada: ${localPart}@`);
  checks.not_disposable = !DISPOSABLE_DOMAINS.has(dominio);
  if (!checks.not_disposable) issues.push(`Dominio descartavel: ${dominio}`);

  if (isBlockedLookupDomain(dominio)) {
    issues.push("Dominio interno ou reservado nao permitido");
    return { email: limpo, valid: false, score: 0, issues, checks };
  }

  const has_a = await possuiRegistroDeEndereco(dominio);
  const servidores = await resolverMx(dominio).catch(() => [] as string[]);
  checks.domain_exists = has_a || servidores.length > 0;
  if (!checks.domain_exists)
    issues.push(`Dominio nao encontrado no DNS: ${dominio}`);
  if (has_a || servidores.length > 0) {
    checks.has_mx = true;
  } else {
    issues.push(`Dominio sem MX nem registro A: ${dominio}`);
  }

  let score = 0;
  if (checks.format) score += 20;
  if (checks.domain_exists) score += 20;
  if (checks.has_mx) score += 25;
  if (checks.not_disposable) score += 20;
  if (checks.not_role_account) score += 15;

  return {
    email: limpo,
    valid: score >= 60 && checks.format && checks.has_mx,
    score,
    issues,
    checks,
    domain_info: { mx_records: servidores.slice(0, 3), has_a_record: has_a },
  };
}

/** Traduz a checagem no veredito persistido: so `valido` ou `invalido`. */
export function statusDeChecagem(c: ChecagemEmail): "valido" | "invalido" {
  return c.valid ? "valido" : "invalido";
}
