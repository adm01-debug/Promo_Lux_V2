import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";
import {
  buildLushaRevealUsageRow,
  logLushaCreditUsage,
} from "../_shared/lusha-credit-log.ts";
import { fetchComPrazo, PRAZOS_MS, TempoLimiteExcedidoError } from "../_shared/fetch-timeout.ts";
import { limparDadoPessoal, limparDadoPessoalProfundo } from "../_shared/dado-pessoal.ts";
import { validarCorpo } from "../_shared/contrato.ts";
import { CorpoRevelacao } from "./schema.ts";
import {
  type LushaRevealResponse,
  mapearContatosRevelados,
  totalRevelado,
} from "./resposta-da-lusha.ts";
import {
  budgetRefusalMessage,
  budgetRefusalStatus,
  checkOrgCreditBudget,
} from "../_shared/org-credit-budget.ts";
import { CABECALHOS_SDK } from "../_shared/cors.ts";
import { respostaDeErro } from "../_shared/erro-resposta.ts";
import { logErro, logWarn } from "../_shared/log-estruturado.ts";
import { resolverOrganizacaoAtiva } from "../_shared/organizacao-ativa.ts";

const LUSHA_API_KEY = Deno.env.get("LUSHA_API_KEY") ?? "";
const LUSHA_REVEAL_URL = "https://api.lusha.com/v2/person";

// ── CORS restrito às origens conhecidas ──────────────────────────────────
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

function getCorsHeaders(req: Request) {
  const origin = req.headers.get("Origin") ?? "";
  const allowed = ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0];
  return {
    "Access-Control-Allow-Origin": allowed,
    "Access-Control-Allow-Headers": CABECALHOS_SDK,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
}

// Reveal (V2) é crédito pago da Lusha por contato — sem limite por org, um
// único usuário autenticado poderia drenar o saldo pago da organização
// inteira em loop. 50/hora é generoso para uso legítimo (bound de 100
// contactIds por chamada já limita o pico de uma única requisição).
const REVEAL_RATE_LIMIT_PER_HOUR = 50;

// Falha de registro de consumo nunca vira erro para o cliente (o crédito já
// foi gasto): só linha de log estruturado, no mesmo formato das demais.
const logCreditLogError = (msg: string, detail: string) =>
  // E178: o detail traz a resposta do banco, que pode citar e-mail de decisor.
  logErro("lusha-reveal", msg, { detalheInterno: limparDadoPessoal(detail) });

/**
 * Revela contatos (emails + telefones) de decisores previamente enfileirados
 * via lusha-decision-makers, usando requestId + contactIds (Lusha V2 Person).
 *
 * ⚠️ REQUER autenticação — endpoint consome créditos pagos.
 *
 * Body:
 * {
 *   requestId: string,
 *   contactIds: string[],
 *   revealEmails?: boolean,   // default true
 *   revealPhones?: boolean,   // default true
 *   metadata?: { bitrix_card_id?: string }
 * }
 */
serve(async (req) => {
  const corsHeaders = getCorsHeaders(req);

  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return new Response(
      JSON.stringify({ error: "Method not allowed" }),
      { status: 405, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  // ── 1) Autenticação obrigatória ─────────────────────────────────────────
  const authHeader = req.headers.get("Authorization") ?? "";
  if (!authHeader.toLowerCase().startsWith("bearer ")) {
    return new Response(
      JSON.stringify({ error: "unauthorized", detail: "Missing Bearer token" }),
      { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
  const SUPABASE_ANON = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
  if (!SUPABASE_URL || !SUPABASE_ANON) {
    return new Response(
      JSON.stringify({ error: "server_misconfigured" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  const supabase = createClient(SUPABASE_URL, SUPABASE_ANON, {
    global: { headers: { Authorization: authHeader } },
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: userData, error: userErr } = await supabase.auth.getUser();
  if (userErr || !userData?.user) {
    return new Response(
      JSON.stringify({ error: "unauthorized", detail: "Invalid or expired token" }),
      { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  // ── 1b) Rate limit por organização — reveal gasta crédito pago da Lusha.
  // Sem isto, qualquer usuário autenticado poderia drenar o saldo pago da
  // org em loop (autenticação sozinha não limita volume de gasto).
  const SUPABASE_SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  // Cliente service_role: usado no rate limit e no registro de consumo de
  // crédito — a tabela lusha_credit_usage_log só aceita escrita de service_role.
  const admin = SUPABASE_SERVICE_ROLE
    ? createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE, {
        auth: { persistSession: false },
      })
    : null;
  const validado = await validarCorpo(req, CorpoRevelacao, {
    escopo: "lusha-reveal",
    headers: corsHeaders,
  });
  if (!validado.ok) return validado.resposta;

  const {
    requestId,
    contactIds,
    revealEmails,
    revealPhones,
    metadata,
    organization_id: orgPedida,
  } = validado.dados;

  // E015: organizacao ativa informada no corpo (vinculo conferido pelo
  // helper); so na ausencia do parametro usa a padrao do usuario.
  const orgAtiva = await resolverOrganizacaoAtiva(
    supabase,
    userData.user.id,
    orgPedida,
  );
  if (!orgAtiva.ok) {
    return new Response(
      JSON.stringify({ error: orgAtiva.erro, detail: orgAtiva.mensagem }),
      { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
  const orgId = orgAtiva.organizationId;

  // Rate limit por organizacao (a org ativa ja foi resolvida acima).
  if (admin) {
    const { data: rl } = await admin.rpc("check_oracle_rate_limit", {
      _organization_id: orgId,
      _action: "lusha_reveal",
      _limit: REVEAL_RATE_LIMIT_PER_HOUR,
    });
    if (rl && Array.isArray(rl) && rl[0] && rl[0].allowed === false) {
      return new Response(
        JSON.stringify({ error: "rate_limit_exceeded", reset_at: rl[0].reset_at, limit: REVEAL_RATE_LIMIT_PER_HOUR }),
        { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json", "Retry-After": "3600" } }
      );
    }
  }

  const revealFields: string[] = [];
  if (revealEmails) revealFields.push("emails");
  if (revealPhones) revealFields.push("phones");

  if (revealFields.length === 0) {
    return new Response(
      JSON.stringify({ error: "Selecione ao menos um campo para revelar (revealEmails ou revealPhones)" }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  // ── 1c) Teto de credito da organizacao. A Lusha cobra por contato
  // revelado; sem esta checagem o teto configurado em "Lusha › Consumo de
  // creditos" nunca era conferido e a organizacao podia estourar o
  // orcamento. Recusa ANTES da chamada paga: falha de verificacao tambem
  // recusa (fail-closed), porque o custo e real.
  const orcamento = await checkOrgCreditBudget(
    admin,
    { organizationId: orgId, provider: "lusha", units: contactIds.length },
    (code, detail) =>
      logWarn("lusha-reveal", "credit_budget_check_failed", {
        codigo: code,
        detalheInterno: limparDadoPessoal(String(detail ?? "")),
      }),
  );
  if (!orcamento.allowed) {
    return new Response(
      JSON.stringify({
        error: "credit_budget_exceeded",
        detail: budgetRefusalMessage(orcamento),
        used: orcamento.usedCredits ?? null,
        limit: orcamento.monthlyLimit ?? null,
      }),
      {
        status: budgetRefusalStatus(orcamento),
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }

  // ── 2) Chave Lusha configurada? ─────────────────────────────────────────
  if (!LUSHA_API_KEY) {
    return new Response(
      JSON.stringify({
        error: "lusha_not_configured",
        detail: "LUSHA_API_KEY não configurada nas secrets do projeto.",
      }),
      { status: 503, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  try {
    let lushaResp: Response;
    try {
      lushaResp = await fetchComPrazo(LUSHA_REVEAL_URL, {
        method: "POST",
        headers: {
          "x-api-key": LUSHA_API_KEY,
          "Content-Type": "application/json",
          "Accept": "application/json",
        },
        body: JSON.stringify({
          requestId,
          contactIds,
          revealEmails,
          revealPhones,
        }),
      }, { prazoMs: PRAZOS_MS.enriquecimento, rotulo: "Lusha reveal" });
    } catch (err) {
      if (!(err instanceof TempoLimiteExcedidoError)) throw err;
      logErro("lusha-reveal", "lusha_api_timeout", {
        prazo_ms: err.prazoMs,
        user_id: userData.user.id,
      });
      // Desistir por prazo não garante que a Lusha não cobrou: a tentativa é
      // registrada para o painel de consumo (etapa 149) não perder o evento.
      await logLushaCreditUsage(
        admin,
        buildLushaRevealUsageRow({
          organizationId: orgId,
          userId: userData.user.id,
          requestId,
          bitrixCardId: metadata?.bitrix_card_id ?? null,
          creditsCharged: 0,
          recordsReturned: 0,
          success: false,
          errorCode: "timeout",
        }),
        logCreditLogError,
      );
      return respostaDeErro({
        status: 504, codigo: "consulta_falhou",
        mensagem: "Não foi possível concluir a operação.",
        detalheInterno: err.message, escopo: "lusha-reveal",
      });;
    }

    if (!lushaResp.ok) {
      const errText = await lushaResp.text();
      logErro("lusha-reveal", "lusha_api_error", {
        status: lushaResp.status,
        user_id: userData.user.id,
      });
      // A chamada falhou: nenhum crédito foi cobrado, mas a tentativa fica
      // registrada para o painel de consumo separar falha de ausência de uso.
      await logLushaCreditUsage(
        admin,
        buildLushaRevealUsageRow({
          organizationId: orgId,
          userId: userData.user.id,
          requestId,
          bitrixCardId: metadata?.bitrix_card_id ?? null,
          creditsCharged: 0,
          recordsReturned: 0,
          success: false,
          errorCode: `http_${lushaResp.status}`,
        }),
        logCreditLogError,
      );
      return new Response(
        JSON.stringify({ error: "Lusha API error", status: lushaResp.status, detail: errText }),
        { status: lushaResp.status, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const data: LushaRevealResponse = await lushaResp.json();

    // Estrutura da V2: data.contacts[contactId] => { data: {...}, error: {...} }
    // O mapeamento vive em resposta-da-lusha.ts para ter teste de contrato
    // (A-134): aqui dentro do serve() nenhum teste alcancava.
    const revealed = mapearContatosRevelados(data);
    const revelados = totalRevelado(revealed);

    // ── Registro do consumo — a Lusha cobrou crédito por esta resposta ──────
    // A linha guarda organização, usuário, custo informado pela API e data.
    // O retorno do log é ignorado de propósito: a revelação já aconteceu.
    await logLushaCreditUsage(
      admin,
      buildLushaRevealUsageRow({
        organizationId: orgId,
        userId: userData.user.id,
        requestId: data.requestId ?? requestId,
        bitrixCardId: metadata?.bitrix_card_id ?? null,
        creditsCharged: data.creditsCharged ?? null,
        recordsReturned: revelados,
        success: true,
      }),
      logCreditLogError,
    );

    return new Response(
      JSON.stringify({
        requestId: data.requestId ?? requestId,
        creditsCharged: data.creditsCharged ?? null,
        totalRevealed: revelados,
        totalRequested: contactIds.length,
        revealed,
        metadata: metadata ?? null,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    return respostaDeErro({
      status: 500, codigo: "consulta_falhou",
      mensagem: "Não foi possível concluir a operação.",
      detalheInterno: (err as Error).message, escopo: "lusha-reveal",
    });;
  }
});
