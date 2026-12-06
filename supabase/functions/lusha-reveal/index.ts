import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import {
  buildLushaRevealUsageRow,
  logLushaCreditUsage,
} from "../_shared/lusha-credit-log.ts";
import { fetchComPrazo, PRAZOS_MS, TempoLimiteExcedidoError } from "../_shared/fetch-timeout.ts";
import { z } from "https://esm.sh/zod@3.23.8";
import {
  budgetRefusalMessage,
  budgetRefusalStatus,
  checkOrgCreditBudget,
} from "../_shared/org-credit-budget.ts";

const LUSHA_API_KEY = Deno.env.get("LUSHA_API_KEY") ?? "";
const LUSHA_REVEAL_URL = "https://api.lusha.com/v2/person";

/**
 * Corpo da revelacao, validado por esquema (item 17 do mapa, achado F36/E3).
 *
 * A validacao manual recusava os campos ausentes, mas com tres furos:
 * `metadata` chegava cru ate `lusha_credit_usage` (qualquer tipo, qualquer
 * tamanho), `revealEmails`/`revealPhones` aceitavam a string "false" como
 * verdadeira, e corpo que nao fosse JSON derrubava a function com 500 em vez
 * de 400. Revelacao consome credito pago: o corpo tem que ser estrito antes
 * da primeira chamada a Lusha.
 *
 * `bitrix_card_id` e o unico campo conhecido de `metadata` (ver contrato no
 * topo do arquivo). Chave desconhecida e descartada em vez de recusada, para
 * nao quebrar chamador que mande algo a mais.
 */
const MetadataSchema = z
  .object({
    bitrix_card_id: z.string().max(100).nullish(),
  })
  .passthrough();

const CorpoSchema = z.object({
  requestId: z.string({ required_error: "Campo 'requestId' obrigatório (retornado por lusha-decision-makers)" })
    .min(1, "Campo 'requestId' obrigatório (retornado por lusha-decision-makers)"),
  contactIds: z.array(z.string().min(1))
    .min(1, "Campo 'contactIds' obrigatório (array de IDs de decisores)")
    .max(100, "contactIds excede o limite (máx. 100 por chamada)"),
  revealEmails: z.boolean().default(true),
  revealPhones: z.boolean().default(true),
  metadata: MetadataSchema.optional(),
});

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
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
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
  console.error(
    JSON.stringify({
      function: "lusha-reveal",
      level: "error",
      msg,
      detail,
      ts: new Date().toISOString(),
    }),
  );

// ── Shapes da resposta Lusha V2 Person (parcial/opcional em quase tudo) ──
interface LushaRevealEmail {
  email?: string;
  type?: string;
}
interface LushaRevealPhone {
  number?: string;
  type?: string;
  doNotCall?: boolean;
}
interface LushaRevealPerson {
  firstName?: string;
  lastName?: string;
  fullName?: string;
  jobTitle?: string;
  emailAddresses?: LushaRevealEmail[];
  phoneNumbers?: LushaRevealPhone[];
  company?: { name?: string; domain?: string; website?: string };
  socialLinks?: { linkedin?: string };
}
interface LushaRevealEntry {
  data?: LushaRevealPerson;
  error?: { message?: string; code?: string };
}
interface LushaRevealResponse {
  requestId?: string;
  creditsCharged?: number;
  contacts?: Record<string, LushaRevealEntry>;
}
interface RevealedContact {
  contactId: string;
  error?: string;
  firstName?: string | null;
  lastName?: string | null;
  fullName?: string | null;
  jobTitle?: string | null;
  emailAddresses?: { email?: string; type: string | null }[];
  phoneNumbers?: { number?: string; type: string | null; doNotCall: boolean | null }[];
  company?: { name: string | null; domain: string | null; website: string | null } | null;
  linkedin?: string | null;
}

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
  const { data: orgId } = await supabase.rpc("default_org_for_current_user");
  if (!orgId) {
    return new Response(
      JSON.stringify({ error: "no_organization", detail: "Usuário sem organização associada" }),
      { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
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

  const corpoParsed = CorpoSchema.safeParse(await req.json().catch(() => null));
  if (!corpoParsed.success) {
    // Mensagem do proprio esquema: o front ja exibe este texto.
    const primeira = corpoParsed.error.issues[0];
    return new Response(
      JSON.stringify({
        error: primeira?.message ?? "Corpo da requisicao invalido",
        campo: primeira?.path?.[0] ?? null,
      }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  const {
    requestId,
    contactIds,
    revealEmails,
    revealPhones,
    metadata,
  } = corpoParsed.data;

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
      console.error(JSON.stringify({
        function: "lusha-reveal",
        level: "warn",
        msg: "credit_budget_check_failed",
        code,
        detail,
        ts: new Date().toISOString(),
      })),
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
      console.error(JSON.stringify({
        function: "lusha-reveal",
        level: "error",
        msg: "lusha_api_timeout",
        prazo_ms: err.prazoMs,
        user_id: userData.user.id,
        ts: new Date().toISOString(),
      }));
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
      return new Response(
        JSON.stringify({ error: "Lusha API timeout", detail: err.message }),
        { status: 504, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (!lushaResp.ok) {
      const errText = await lushaResp.text();
      console.error(JSON.stringify({
        function: "lusha-reveal",
        level: "error",
        msg: "lusha_api_error",
        status: lushaResp.status,
        user_id: userData.user.id,
        ts: new Date().toISOString(),
      }));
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
    const revealed: RevealedContact[] = [];
    const contactsMap = data.contacts ?? {};

    for (const [contactId, entry] of Object.entries(contactsMap)) {
      if (entry.error) {
        const err = entry.error as { message?: string; code?: string };
        revealed.push({
          contactId,
          error: err.message || err.code || "reveal_failed",
        });
        continue;
      }

      const person = entry.data ?? {};
      revealed.push({
        contactId,
        firstName: person.firstName ?? null,
        lastName: person.lastName ?? null,
        fullName:
          person.fullName ??
          (`${person.firstName ?? ""} ${person.lastName ?? ""}`.trim() ||
            null),
        jobTitle: person.jobTitle ?? null,
        emailAddresses: (person.emailAddresses ?? []).map((e) => ({
          email: e.email,
          type: e.type ?? null,
        })),
        phoneNumbers: (person.phoneNumbers ?? []).map((p) => ({
          number: p.number,
          type: p.type ?? null,
          doNotCall: p.doNotCall ?? null,
        })),
        company: person.company
          ? {
              name: person.company.name ?? null,
              domain: person.company.domain ?? null,
              website: person.company.website ?? null,
            }
          : null,
        linkedin: person.socialLinks?.linkedin ?? null,
      });
    }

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
        recordsReturned: revealed.filter((r) => !r.error).length,
        success: true,
      }),
      logCreditLogError,
    );

    return new Response(
      JSON.stringify({
        requestId: data.requestId ?? requestId,
        creditsCharged: data.creditsCharged ?? null,
        totalRevealed: revealed.filter((r) => !r.error).length,
        totalRequested: contactIds.length,
        revealed,
        metadata: metadata ?? null,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: "Internal error", detail: (err as Error).message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
