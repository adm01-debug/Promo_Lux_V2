// ============================================================================
// oracle-enrich-contact
// Fase 4 — Substitui o subprocesso do n8n.
// Input: { contact_ids: uuid[1..50] }
// Para cada contato:
//   1. Marca enrichment_status='enriching' via UPDATE ... RETURNING id (skip se já enriquecendo)
//   2. Chama findEmailAll + findPhone em paralelo (LeadContact)
//   3. Escolhe melhor email/phone (verified > work > primeiro)
//   4. Normaliza telefone BR
//   5. UPSERT parcial: só grava email/phone se antes eram null
//   6. Marca status final: enriched | not_found | error_*
// Circuit breakers separados por serviço (email/phone).
// ============================================================================
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";
import type { SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";
import { validarCorpo } from "../_shared/contrato.ts";
import { CorpoEnriquecerContato } from "./schema.ts";
import { getCookie, CookieVaultUnavailable, CookieNotReady } from "../_shared/cookies.ts";
import { findEmailAll, findPhone, LeadContactError, type FoundEmail, type FoundPhone } from "../_shared/leadcontact-client.ts";
import { formatPhoneBitrix } from "../_shared/phone-br.ts";
import { checkCircuitBreaker, reportFailure, reportSuccess } from "../_shared/circuit-breaker.ts";
import { OracleLogger } from "../_shared/oracle-logger.ts";
import { logErro } from "../_shared/log-estruturado.ts";
import { updateContact } from "../_shared/safe-update.ts";
import { checarEmailSemCusto, statusDeChecagem } from "../_shared/validacao-email.ts";
import { getUserOrgIds } from "../_shared/org-membership.ts";
import {
  executarWaterfall,
  linhaDeCusto,
  type ExecutorDeProvider,
  type PassoDoWaterfall,
  type TabelaDePrecos,
} from "../_shared/enrichment-waterfall.ts";
import { CABECALHOS_SDK } from "../_shared/cors.ts";
import { respostaDeErro } from "../_shared/erro-resposta.ts";

const ALLOWED_ORIGINS = [
  "https://promo-lux-v2.vercel.app",
  "http://localhost:8080",
  "http://localhost:8081",
  "http://localhost:8082",
  "http://localhost:5173",
  "http://127.0.0.1:8080",
  "http://127.0.0.1:8081",
  "http://127.0.0.1:8082",
  "http://127.0.0.1:5173",
];
function corsFor(req: Request) {
  const origin = req.headers.get("Origin") ?? "";
  const allowed = ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0];
  return {
    "Access-Control-Allow-Origin": allowed,
    "Access-Control-Allow-Headers": CABECALHOS_SDK,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
}

interface ContactRow {
  id: string;
  organization_id: string;
  user_id: string;
  linkedin_url: string | null;
  email: string | null;
  phone_formatted: string | null;
  enrichment_status: string | null;
}

interface EnrichResult {
  contact_id: string;
  status: "enriched" | "not_found" | "error_auth" | "error_rate_limit" | "error_other" | "skipped";
  email?: string | null;
  phone?: string | null;
  error?: string;
}

function pickBestEmail(emails: FoundEmail[]): FoundEmail | null {
  if (emails.length === 0) return null;
  const verified = emails.find((e) => e.verified);
  if (verified) return verified;
  const work = emails.find((e) => (e.type ?? "").toLowerCase() === "work");
  return work ?? emails[0];
}

function pickBestPhone(phones: FoundPhone[]): FoundPhone | null {
  if (phones.length === 0) return null;
  const brMobile = phones.find((p) => p.normalized.country === "BR" && p.normalized.is_mobile);
  if (brMobile) return brMobile;
  const br = phones.find((p) => p.normalized.country === "BR");
  return br ?? phones[0];
}

/**
 * D7: preco vigente de cada provider/capacidade da organizacao. Erro aqui nao
 * pode impedir o enriquecimento -- sem preco, o custo da tentativa fica 0 e o
 * provider continua sendo chamado.
 */
async function lerPrecosDeEnriquecimento(
  admin: SupabaseClient,
  organizationId: string,
  logger: OracleLogger,
): Promise<TabelaDePrecos[]> {
  const { data, error } = await admin
    .from("enrichment_provider_pricing")
    .select("provider, capability, unit_cost_usd")
    .eq("organization_id", organizationId);
  if (error) {
    await logger.log({
      step: "read_pricing", status: "degraded", level: "warn",
      message: "tabela de precos de enriquecimento indisponivel",
      errorDetail: error.message, metadata: { organization_id: organizationId },
    });
    return [];
  }
  return (data ?? []).map((row) => ({
    provider: String(row.provider),
    capability: row.capability as TabelaDePrecos["capability"],
    unit_cost_usd: Number(row.unit_cost_usd ?? 0),
  }));
}

/**
 * D7: grava uma linha por tentativa de provider. Best effort de proposito --
 * o dado do contato ja foi salvo; perder a trilha de custo nao pode desfazer
 * o enriquecimento nem derrubar o lote.
 */
async function registrarCustoDaTentativa(
  admin: SupabaseClient,
  logger: OracleLogger,
  contact: ContactRow,
  attemptId: string,
  passos: PassoDoWaterfall[],
): Promise<void> {
  if (passos.length === 0) return;
  const linhas = passos.map((passo) =>
    linhaDeCusto(contact.organization_id, contact.id, attemptId, passo)
  );
  const { error } = await admin.from("enrichment_provider_runs").insert(linhas);
  if (error) {
    await logger.log({
      step: "record_enrichment_cost", status: "degraded", level: "warn",
      message: "nao foi possivel registrar custo do enriquecimento",
      errorDetail: error.message, metadata: { contact_id: contact.id, attempt_id: attemptId },
    });
  }
}


async function enrichOne(
  admin: SupabaseClient,
  contact: ContactRow,
  logger: OracleLogger,
): Promise<EnrichResult> {
  if (!contact.linkedin_url) {
    await updateContact(admin, logger, contact.id, {
      enrichment_status: "not_found",
      last_error: "sem linkedin_url",
      last_enriched_at: new Date().toISOString(),
    }, "mark_not_found");
    return { contact_id: contact.id, status: "not_found", error: "sem linkedin_url" };
  }

  // D7: dois waterfalls independentes (email e phone). Hoje cada um tem um
  // provider com credencial ativa (LeadContact); o engine aceita mais na ordem
  // e cada tentativa vai para `enrichment_provider_runs` com o custo vigente.
  const attemptId = crypto.randomUUID();
  const precos = await lerPrecosDeEnriquecimento(admin, contact.organization_id, logger);

  const coletado: {
    email: FoundEmail | null;
    rawEmail: unknown;
    phone: FoundPhone | null;
    rawPhone: unknown;
  } = { email: null, rawEmail: null, phone: null, rawPhone: null };

  const executorEmail: ExecutorDeProvider = {
    provider: "leadcontact",
    execution: async () => {
      try {
        const r = await findEmailAll(contact.linkedin_url!);
        coletado.rawEmail = r.raw;
        coletado.email = pickBestEmail(r.emails);
        await reportSuccess(admin, "leadcontact_email");
        return coletado.email
          ? { status: "hit" as const, campos: ["email"] }
          : { status: "miss" as const, campos: [] };
      } catch (err) {
        const status = err instanceof LeadContactError ? err.status : undefined;
        await reportFailure(admin, "leadcontact_email");
        await logger.log({
          step: "enrich_email", status: "error", level: "error",
          message: "leadcontact email falhou", errorDetail: (err as Error).message,
          httpStatus: status, metadata: { contact_id: contact.id },
        });
        return {
          status: "error" as const,
          campos: [],
          httpStatus: status,
          erro: (err as Error).message,
        };
      }
    },
  };

  const executorPhone: ExecutorDeProvider = {
    provider: "leadcontact",
    execution: async () => {
      try {
        const r = await findPhone(contact.linkedin_url!);
        coletado.rawPhone = r.raw;
        coletado.phone = pickBestPhone(r.phones);
        await reportSuccess(admin, "leadcontact_phone");
        return coletado.phone
          ? { status: "hit" as const, campos: ["phone"] }
          : { status: "miss" as const, campos: [] };
      } catch (err) {
        const status = err instanceof LeadContactError ? err.status : undefined;
        await reportFailure(admin, "leadcontact_phone");
        await logger.log({
          step: "enrich_phone", status: "error", level: "error",
          message: "leadcontact phone falhou", errorDetail: (err as Error).message,
          httpStatus: status, metadata: { contact_id: contact.id },
        });
        return {
          status: "error" as const,
          campos: [],
          httpStatus: status,
          erro: (err as Error).message,
        };
      }
    },
  };

  const [passosEmail, passosPhone] = await Promise.all([
    executarWaterfall([executorEmail], "email", precos),
    executarWaterfall([executorPhone], "phone", precos),
  ]);

  await registrarCustoDaTentativa(
    admin, logger, contact, attemptId, [...passosEmail, ...passosPhone],
  );

  const statusDaCapacidade = (
    passos: PassoDoWaterfall[],
  ): "ok" | "auth" | "rate" | "other" | "empty" => {
    const ultimo = passos[passos.length - 1];
    if (!ultimo || ultimo.status === "miss") return "empty";
    if (ultimo.status === "hit") return "ok";
    const http = ultimo.http_status;
    if (http === 401 || http === 403) return "auth";
    if (http === 429) return "rate";
    return "other";
  };
  const emailStatus = statusDaCapacidade(passosEmail);
  const phoneStatus = statusDaCapacidade(passosPhone);

  // Decide status final
  let finalStatus: EnrichResult["status"];
  let errMsg: string | null = null;
  if (emailStatus === "auth" || phoneStatus === "auth") {
    finalStatus = "error_auth";
    errMsg = "cookie leadcontact inválido/expirado";
  } else if (emailStatus === "rate" || phoneStatus === "rate") {
    finalStatus = "error_rate_limit";
    errMsg = "leadcontact rate limit";
  } else if (emailStatus === "other" && phoneStatus === "other") {
    finalStatus = "error_other";
    errMsg = "falhas em email e phone";
  } else if (!coletado.email && !coletado.phone) {
    finalStatus = "not_found";
  } else {
    finalStatus = "enriched";
  }

  // UPSERT parcial: só sobrescreve se antes era null
  const updates: Record<string, unknown> = {
    enrichment_status: finalStatus,
    last_enriched_at: new Date().toISOString(),
    last_error: errMsg,
    enrichment_attempts: 1,
    raw_leadcontact_email: coletado.rawEmail,
    raw_leadcontact_phone: coletado.rawPhone,
  };
  if (coletado.email && !contact.email) {
    updates.email = coletado.email.email;
    updates.email_source = "leadcontact";
    // E073: o veredito de formato+MX acompanha o e-mail enriquecido. A
    // campanha deixa de fora quem estiver 'invalido'/'inexistente'; falha de
    // DNS nunca derruba o enriquecimento (fica sem status, como antes).
    try {
      const checagem = await checarEmailSemCusto(coletado.email.email);
      updates.email_validation_status = statusDeChecagem(checagem);
      updates.email_validated_at = new Date().toISOString();
    } catch (err) {
      logErro("oracle-enrich-contact", "validacao_email_falhou", {
        contact_id: contact.id,
        motivo: err instanceof Error ? err.message : String(err),
      });
    }
  }
  if (coletado.phone && !contact.phone_formatted) {
    updates.phone_raw = coletado.phone.raw;
    updates.phone_formatted = formatPhoneBitrix(coletado.phone.normalized) ?? coletado.phone.raw;
    updates.phone_source = "leadcontact";
  }


  await updateContact(admin, logger, contact.id, updates, "save_enrichment");

  return {
    contact_id: contact.id,
    status: finalStatus,
    email: coletado.email?.email ?? null,
    phone: coletado.phone?.normalized.e164 ?? coletado.phone?.raw ?? null,
    error: errMsg ?? undefined,
  };
}

serve(async (req) => {
  const cors = corsFor(req);
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "method_not_allowed" }), {
      status: 405, headers: { ...cors, "Content-Type": "application/json" },
    });
  }

  const correlationId = crypto.randomUUID();
  const startedAt = Date.now();

  // Auth
  const authHeader = req.headers.get("Authorization") ?? "";
  if (!authHeader.toLowerCase().startsWith("bearer ")) {
    return new Response(JSON.stringify({ error: "unauthorized" }), {
      status: 401, headers: { ...cors, "Content-Type": "application/json" },
    });
  }
  const userClient = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_ANON_KEY")!,
    { global: { headers: { Authorization: authHeader } }, auth: { persistSession: false } },
  );
  const { data: userData, error: uErr } = await userClient.auth.getUser();
  if (uErr || !userData?.user) {
    return new Response(JSON.stringify({ error: "unauthorized" }), {
      status: 401, headers: { ...cors, "Content-Type": "application/json" },
    });
  }
  const userId = userData.user.id;

  // Input
  const validado = await validarCorpo(req, CorpoEnriquecerContato, {
    escopo: "oracle-enrich-contact",
    headers: cors,
  });
  if (!validado.ok) return validado.resposta;
  const input = validado.dados;

  const admin = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    { auth: { persistSession: false } },
  );

  const logger = new OracleLogger({
    admin, source: "oracle-enrich-contact", correlationId,
    userId, organizationId: null,
  });

  // Circuit breakers pré-execução
  for (const svc of ["cookie_vault", "leadcontact_email", "leadcontact_phone"]) {
    if (!(await checkCircuitBreaker(admin, svc))) {
      await logger.log({ step: "cb_check", status: "error", level: "error", message: `${svc} aberto` });
      return new Response(JSON.stringify({ error: `${svc}_open` }), {
        status: 503, headers: { ...cors, "Content-Type": "application/json" },
      });
    }
  }

  // Preflight cookie leadcontact
  try {
    await getCookie("leadcontact");
    await reportSuccess(admin, "cookie_vault");
  } catch (err) {
    await reportFailure(admin, "cookie_vault");
    const isNotReady = err instanceof CookieNotReady;
    const isUnavailable = err instanceof CookieVaultUnavailable;
    await logger.log({
      step: "cookie_preflight", status: "error", level: "error",
      message: "cookie leadcontact indisponível",
      errorDetail: (err as Error).message, transient: isUnavailable,
    });
    logErro("oracle-enrich-contact", "cookie_preflight_falhou", { detalheInterno: (err as Error).message }, req);
    return respostaDeErro({
      status: 503, codigo: "consulta_falhou",
      mensagem: "Não foi possível concluir a operação.",
      detalheInterno: (err as Error).message, escopo: "oracle-enrich-contact",
    });;
  }

  // service_role ignora RLS: sem esta checagem, um usuário autenticado em
  // qualquer org poderia enviar contact_ids de outra organização e a função
  // gastaria créditos LeadContact e gravaria email/telefone descoberto em
  // contatos de um tenant alheio (IDOR cross-tenant).
  const allowedOrgIds = await getUserOrgIds(admin, userId);
  if (allowedOrgIds.length === 0) {
    await logger.log({ step: "org_check", status: "skipped", level: "warn", message: "usuário sem organização — nenhum contato elegível" });
    return new Response(
      JSON.stringify({ results: [], summary: { enriched: 0, not_found: 0, error_auth: 0, error_rate_limit: 0, error_other: 0, skipped: input.contact_ids.length }, skipped: input.contact_ids, correlation_id: correlationId }),
      { headers: { ...cors, "Content-Type": "application/json" } },
    );
  }

  // Carrega contatos e "trava" via UPDATE atômico (só quem ainda não está enriching)
  const { data: locked, error: lockErr } = await admin
    .from("lusha_contacts")
    .update({ enrichment_status: "enriching", enrichment_attempts: 0 })
    .in("id", input.contact_ids)
    .in("organization_id", allowedOrgIds)
    .neq("enrichment_status", "enriching")
    .select("id, organization_id, user_id, linkedin_url, email, phone_formatted, enrichment_status");

  if (lockErr) {
    await logger.log({ step: "lock_contacts", status: "error", level: "error", message: "falha ao travar contatos", errorDetail: lockErr.message });
    return respostaDeErro({
      status: 500, codigo: "lock_failed",
      mensagem: "Não foi possível concluir a operação.",
      detalheInterno: lockErr.message, escopo: "oracle-enrich-contact",
    });;
  }

  const contacts = (locked ?? []) as unknown as ContactRow[];
  const skipped = input.contact_ids.filter((id) => !contacts.some((c) => c.id === id));

  // Processa serialmente para não estourar o LeadContact (que é rate-limited)
  const results: EnrichResult[] = [];
  for (const contact of contacts) {
    try {
      const r = await enrichOne(admin, contact, logger);
      results.push(r);
      // Se cookie caiu no meio, abandona o lote
      if (r.status === "error_auth") break;
    } catch (err) {
      results.push({ contact_id: contact.id, status: "error_other", error: (err as Error).message });
      await updateContact(admin, logger, contact.id, {
        enrichment_status: "error_other",
        last_error: (err as Error).message,
        last_enriched_at: new Date().toISOString(),
      }, "mark_error");
    }
  }

  const summary = {
    enriched: results.filter((r) => r.status === "enriched").length,
    not_found: results.filter((r) => r.status === "not_found").length,
    error_auth: results.filter((r) => r.status === "error_auth").length,
    error_rate_limit: results.filter((r) => r.status === "error_rate_limit").length,
    error_other: results.filter((r) => r.status === "error_other").length,
    skipped: skipped.length,
  };

  await logger.log({
    step: "batch_done",
    status: summary.error_auth > 0 ? "error" : "success",
    message: `lote concluído: ${summary.enriched} enriquecidos, ${summary.not_found} não encontrados, ${summary.error_auth + summary.error_rate_limit + summary.error_other} erros`,
    durationMs: Date.now() - startedAt,
    metadata: summary,
  });

  return new Response(
    JSON.stringify({
      results, summary, skipped, correlation_id: correlationId,
    }),
    { headers: { ...cors, "Content-Type": "application/json" } },
  );
});
