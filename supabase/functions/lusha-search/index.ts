import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";
import { validarCorpo } from "../_shared/contrato.ts";
import { chamarPainelLusha } from "../_shared/lusha-client.ts";
import { limparDadoPessoal, limparDadoPessoalProfundo } from "../_shared/dado-pessoal.ts";
import { CorpoBusca } from "./schema.ts";
import { resolveDepartments, findPtLabelForEn } from "../_shared/departmentMap.ts";
import { noteRateLimitSuccess, withinFailOpenTolerance } from "../_shared/api-rate-limit.ts";
import { filtrarPorPreferencia } from "../_shared/notification-preferences.ts";
import { corsPara } from "../_shared/cors.ts";
import { respostaDeErro } from "../_shared/erro-resposta.ts";
import {
  budgetRefusalMessage,
  budgetRefusalStatus,
  checkOrgCreditBudget,
} from "../_shared/org-credit-budget.ts";
import { buildLushaLinhaDeUso, logLushaCreditUsage } from "../_shared/lusha-credit-log.ts";

// ── Quota diária por usuário (server-side) ──
const DAILY_SEARCH_QUOTA = Number(Deno.env.get("LUSHA_DAILY_QUOTA") ?? "50");

// ── CORS ──
// ── Structured Logger ──
// E178: a busca carrega nome/e-mail do decisor no payload; o que sai no log
// passa pelo filtro para nao identificar a pessoa.
function createLogger(requestId: string) {
  const base = { function: "lusha-search", request_id: requestId };
  const linha = (level: string, msg: string, d?: Record<string, unknown>) =>
    JSON.stringify(limparDadoPessoalProfundo({ ...base, level, msg, ...d, ts: new Date().toISOString() }));
  return {
    info:  (msg: string, d?: Record<string, unknown>) => console.info(linha("info", msg, d)),
    warn:  (msg: string, d?: Record<string, unknown>) => console.warn(linha("warn", msg, d)),
    error: (msg: string, d?: Record<string, unknown>) => console.error(linha("error", msg, d)),
  };
}

// DEPT_MAP e resolveDepartments movidos para ../_shared/departmentMap.ts
// (P2-15: single source of truth entre Edge Function e front-end)

async function fetchLushaCookie(log: ReturnType<typeof createLogger>): Promise<{ cookie: string; token: string; cnpj: string } | null> {
  const selfHostedUrl = Deno.env.get("SUPABASE_EXTERNAL_URL") ?? "https://supabase.atomicabr.com.br";
  const selfHostedKey = (Deno.env.get("EXTERNAL_VAULT_ANON_KEY") ?? Deno.env.get("SUPABASE_EXTERNAL_ANON_KEY") ?? "");

  if (!selfHostedKey) {
    log.error("cookie_fetch_missing_env", { hint: "Set SUPABASE_EXTERNAL_ANON_KEY" });
    return null;
  }

  const res = await fetch(
    `${selfHostedUrl}/rest/v1/cookies_config?servico=eq.lusha&select=cookie,token,cnpj,health_status&limit=1`,
    {
      headers: {
        "apikey": selfHostedKey,
        "Authorization": `Bearer ${selfHostedKey}`,
      },
      signal: AbortSignal.timeout(5000),
    }
  );

  if (!res.ok) {
    log.error("cookie_fetch_error", { status: res.status });
    return null;
  }

  const rows: Array<{ cookie: string; token: string; cnpj: string; health_status: string }> = await res.json();
  if (!rows.length) {
    log.error("cookie_not_found");
    return null;
  }

  const row = rows[0];
  if (row.health_status === "expired" || row.health_status === "error") {
    log.warn("cookie_unhealthy", { health_status: row.health_status });
  }

  return { cookie: row.cookie, token: row.token, cnpj: row.cnpj };
}

async function resolveCompanyLid(
  companyName: string,
  cookie: string,
  log: ReturnType<typeof createLogger>
): Promise<{ name: string; company_lid: string } | null> {
  // E087: transporte (URL, cabeçalho, prazo e leitura) vem de _shared/lusha-client.ts.
  try {
    const data = (await chamarPainelLusha("companyName", { texto: companyName, cookie })) as
      | { companyName?: Array<{ name: string; company_lid: string }> }
      | Array<{ name: string; company_lid: string }>;
    const companies: Array<{ name: string; company_lid: string }> =
      (data as { companyName?: Array<{ name: string; company_lid: string }> })?.companyName ??
      (data as Array<{ name: string; company_lid: string }>) ??
      [];
    return Array.isArray(companies) && companies.length > 0 ? companies[0] : null;
  } catch (err) {
    log.error("lusha_company_resolve_exception", { error: (err as Error).message });
    return null;
  }
}

async function searchContacts(
  companyInfo: { name: string; company_lid: string },
  departmentEn: string,
  cookie: string,
  sessionSize: number,
  log: ReturnType<typeof createLogger>
): Promise<Array<Record<string, unknown>>> {
  const body = {
    filters: {
      contactName: [],
      companyName: [{
        name: companyInfo.name,
        isExclude: false,
        company_lid: companyInfo.company_lid,
        domains_homepage: "",
      }],
      companyLocation: [],
      contactLocation: [],
      contactDepartment: [{ value: departmentEn, label: departmentEn, isExclude: false }],
      contactJobTitle: [],
      companyRevenue: [],
      contactExistingDataPoints: [],
      companySize: [],
      contactSeniority: [],
      companyIndustryLabels: [],
      companyLinkedinUrls: [],
      contactLinkedinUrls: [],
      companyType: [],
      companyFoundedYear: [],
      contactJobChange: [],
      previousJobTitle: [],
      previousCompanyName: [],
      companyFundingDates: [],
      companyFundingAmounts: [],
      companyFundingStages: [],
      companyFundingTypes: [],
      companyFundingIsIPO: [],
      companyKeywords: [],
    },
    filtersMetadata: {
      excludeRevealedContacts: false,
      isViewEmployeesMode: false,
      excludePartialProfiles: false,
    },
    display: "contacts",
    results_offset: { offset: 0, size: sessionSize },
    sessionId: crypto.randomUUID(),
    searchTrigger: "agents_filter_panel_draft",
    product: "agents_api",
    savedSearchId: 0,
    isSaved: false,
    pageAbove400: null,
    totalPagesAbove400: 0,
  };

  try {
    // E087: mesmo transporte do Oráculo (prazo 20s, igual ao searchDecisors).
    const data = (await chamarPainelLusha("search-agent", { corpo: body, cookie })) as {
      contacts?: { total?: number; results?: Array<Record<string, unknown>> };
      results?: Array<Record<string, unknown>>;
    };
    const results = data?.contacts?.results ?? data?.results ?? [];
    log.info("lusha_search_result", {
      dept: departmentEn,
      total: data?.contacts?.total ?? 0,
      returned: results.length,
    });
    return Array.isArray(results) ? results : [];
  } catch (err) {
    log.error("lusha_search_exception", { error: (err as Error).message, dept: departmentEn });
    return [];
  }
}

serve(async (req) => {
  const requestId = crypto.randomUUID();
  const log = createLogger(requestId);
  const corsHeaders = corsPara(req);

  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const start = performance.now();

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const anonKey     = Deno.env.get("SUPABASE_ANON_KEY")!;

  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const anonClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authHeader } },
  });
  const { data: { user }, error: userError } = await anonClient.auth.getUser();
  if (userError || !user) {
    log.warn("auth_invalid", { error: userError?.message });
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const supabase = createClient(supabaseUrl, supabaseKey);

  const validado = await validarCorpo(req, CorpoBusca, {
    escopo: "lusha-search",
    headers: corsHeaders,
  });
  if (!validado.ok) return validado.resposta;
  const input = validado.dados;

  log.info("search_start", {
    company: input.company_name,
    departments: input.departments,
    user_id: user.id,
  });

  // ── Organizacao da busca ──
  // O insert da sessao roda com service_role, onde `auth.uid()` e nulo: o
  // default `default_org_for_current_user()` devolvia NULL e a sessao morria
  // em "null value in column organization_id ... violates not-null". Por isso
  // a organizacao e resolvida aqui e enviada no insert. Com `organization_id`
  // no corpo (a organizacao ativa na tela), o vinculo e conferido; sem ele,
  // cai na primeira organizacao do usuario, como antes.
  let organizationId: string | null = null;
  if (input.organization_id) {
    const { data: vinculo } = await supabase
      .from("organization_members")
      .select("organization_id")
      .eq("user_id", user.id)
      .eq("organization_id", input.organization_id)
      .maybeSingle();
    if (!vinculo) {
      return new Response(JSON.stringify({ error: "not_a_member" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    organizationId = input.organization_id;
  } else {
    const { data: primeiroVinculo } = await supabase
      .from("organization_members")
      .select("organization_id")
      .eq("user_id", user.id)
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle();
    organizationId = (primeiroVinculo as { organization_id: string } | null)?.organization_id ?? null;
  }
  if (!organizationId) {
    return new Response(JSON.stringify({ error: "no_organization" }), {
      status: 403,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  // ── P1-8: Enforcement de quota diária server-side ──
  const startOfDayIso = new Date(new Date().toISOString().slice(0, 10) + "T00:00:00.000Z").toISOString();
  const { count: todayCount, error: quotaErr } = await supabase
    .from("lusha_search_sessions")
    .select("id", { count: "exact", head: true })
    .eq("user_id", user.id)
    .gte("created_at", startOfDayIso);
  if (quotaErr) {
    // Etapa 231: falha fechado. Antes a contagem indisponivel LIBERAVA a busca
    // paga -- um erro de banco (ou um laco de repeticao que o provoque) tirava
    // o teto diario do ar sem aviso. A tolerancia curta de
    // `_shared/api-rate-limit.ts` (mesma regra da etapa 038) cobre o soluco
    // momentaneo: se esta instancia contou com sucesso nos ultimos 60 s, o
    // request passa; passado isso, a resposta e 503.
    log.warn("quota_check_failed", { error: quotaErr.message });
    if (!withinFailOpenTolerance()) {
      return new Response(
        JSON.stringify({
          error: "quota_unavailable",
          detail: "Nao foi possivel verificar a cota diaria. Tente novamente em instantes.",
        }),
        {
          status: 503,
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
            "Retry-After": "5",
          },
        },
      );
    }
  } else {
    noteRateLimitSuccess();
    if ((todayCount ?? 0) >= DAILY_SEARCH_QUOTA) {
      log.warn("quota_exceeded", { user_id: user.id, used: todayCount, limit: DAILY_SEARCH_QUOTA });
      return new Response(
        JSON.stringify({
          error: "quota_exceeded",
          detail: `Limite diário de ${DAILY_SEARCH_QUOTA} buscas atingido. Tente novamente amanhã.`,
          used: todayCount,
          limit: DAILY_SEARCH_QUOTA,
        }),
        {
          status: 429,
          headers: {
            ...corsHeaders,
            "Content-Type": "application/json",
            "Retry-After": "3600",
            "X-RateLimit-Limit": String(DAILY_SEARCH_QUOTA),
            "X-RateLimit-Remaining": "0",
          },
        }
      );
    }
  }

  // E110: toda consulta paga passa pela trava de teto antes de sair. Sem teto
  // cadastrado ou acima do limite, a chamada a Lusha NAO acontece (0 chamadas).
  const orcamento = await checkOrgCreditBudget(
    supabase,
    { organizationId, provider: "lusha", units: 1 },
    (code, detail) => log.warn("credit_budget_check_failed", { codigo: code, detalhe: String(detail ?? "").slice(0, 200) }),
  );
  if (!orcamento.allowed) {
    log.warn("credit_budget_exceeded", { organization_id: organizationId, configured: orcamento.configured });
    return new Response(
      JSON.stringify({
        error: "credit_budget_exceeded",
        detail: budgetRefusalMessage(orcamento),
        used: orcamento.usedCredits ?? null,
        limit: orcamento.monthlyLimit ?? null,
      }),
      { status: budgetRefusalStatus(orcamento), headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  const { mapped: deptsMapped, notFound: deptsNotFound } = resolveDepartments(input.departments);
  for (const d of deptsNotFound) log.warn("dept_unmapped", { dept: d });

  if (deptsMapped.length === 0) {
    return new Response(
      JSON.stringify({
        error: "No mappable departments",
        departments_not_found: deptsNotFound,
        hint: "Check the department list: compras, marketing, rh, ti, vendas, financeiro, diretoria, engenharia, etc.",
      }),
      { status: 422, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  const { data: session, error: sessionError } = await supabase
    .from("lusha_search_sessions")
    .insert({
      user_id:              user.id,
      company_name:         input.company_name,
      company_id:           input.company_id ?? null,
      departments_requested: input.departments,
      departments_mapped:    deptsMapped,
      departments_not_found: deptsNotFound,
      bitrix_card_id:        input.bitrix_card_id ?? null,
      bitrix_user_id:        input.bitrix_user_id ?? null,
      organization_id:      organizationId,
      status:               "running",
    })
    .select("id, organization_id")
    .single();

  if (sessionError || !session) {
    log.error("session_create_error", { error: sessionError?.message });
    return new Response(JSON.stringify({ error: "Failed to create search session" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const sessionId = session.id;
  log.info("session_created", { session_id: sessionId, organization_id: organizationId });

  // Helper: registra a execução na trilha de auditoria (best-effort, nunca quebra o fluxo).
  const writeExecutionAudit = async (
    outcome: "completed" | "error",
    extra: Record<string, unknown>,
  ) => {
    try {
      await supabase.from("audit_logs").insert({
        actor_id: user.id,
        organization_id: organizationId,
        table_name: "lusha_search_sessions",
        record_id: sessionId,
        action: "execute",
        metadata: {
          function: "lusha-search",
          request_id: requestId,
          outcome,
          params: {
            company_name: input.company_name,
            company_id: input.company_id ?? null,
            departments_requested: input.departments,
            departments_mapped: deptsMapped,
            departments_not_found: deptsNotFound,
            session_size: input.session_size,
            bitrix_card_id: input.bitrix_card_id ?? null,
          },
          result: extra,
        },
      });
    } catch (e) {
      log.warn("audit_log_write_failed", { error: (e as Error).message });
    }
  };

  try {
    const cookieData = await fetchLushaCookie(log);
    if (!cookieData) {
      await supabase.from("lusha_search_sessions").update({
        status: "error",
        error_message: "Lusha cookie not available or unhealthy. Check cookies_health_dashboard.",
        completed_at: new Date().toISOString(),
      }).eq("id", sessionId);

      return new Response(
        JSON.stringify({
          error: "Lusha cookie unavailable",
          session_id: sessionId,
          hint: "Update cookie at supabase.atomicabr.com.br → cookies_config where servico=lusha",
        }),
        { status: 503, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const companyInfo = await resolveCompanyLid(input.company_name, cookieData.cookie, log);
    if (!companyInfo) {
      await supabase.from("lusha_search_sessions").update({
        status: "error",
        error_message: `Company "${input.company_name}" not found in Lusha. Check company name spelling.`,
        completed_at: new Date().toISOString(),
      }).eq("id", sessionId);

      return new Response(
        JSON.stringify({
          error: "Company not found in Lusha",
          session_id: sessionId,
          company_name: input.company_name,
        }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    await supabase.from("lusha_search_sessions")
      .update({ lusha_company_lid: companyInfo.company_lid })
      .eq("id", sessionId);

    log.info("company_resolved", { company_lid: companyInfo.company_lid, resolved_name: companyInfo.name });

    let totalFound = 0;
    const insertedContacts: Array<Record<string, unknown>> = [];

    for (const deptEn of deptsMapped) {
      if (deptsMapped.indexOf(deptEn) > 0) {
        await new Promise(r => setTimeout(r, 1500));
      }

      const contacts = await searchContacts(
        companyInfo,
        deptEn,
        cookieData.cookie,
        input.session_size,
        log
      );

      totalFound += contacts.length;

      const deptPt = findPtLabelForEn(deptEn, input.departments);

      for (const contact of contacts) {
        const socialLink = (contact.social_link as string) ?? null;
        const fullName   = (contact as { name?: { full?: string } })?.name?.full ?? (contact.full_name as string) ?? "";
        const jobTitle   = (contact as { job_title?: { raw?: string } })?.job_title?.raw ?? (contact.job_title as string) ?? null;

        if (!fullName) continue;

        const { data: inserted, error: insertError } = await supabase
          .from("lusha_contacts")
          .upsert({
            user_id:           user.id,
            // Sem isto o default `default_org_for_current_user()` devolve NULL
            // sob service_role e o contato nao e gravado.
            organization_id:   organizationId,
            session_id:        sessionId,
            company_id:        input.company_id ?? null,
            lusha_company_name: companyInfo.name,
            lusha_company_lid:  companyInfo.company_lid,
            full_name:         fullName,
            job_title:         jobTitle,
            department_pt:     deptPt,
            department_en:     deptEn,
            linkedin_url:      socialLink,
            enrichment_status: "pending",
            confidence_score:  60,
            raw_lusha_payload: contact as Record<string, unknown>,
            n8n_workflow_id:   "lusha-search-edge-fn",
            n8n_execution_id:  requestId,
          }, {
            onConflict: "organization_id,linkedin_public_id",
            ignoreDuplicates: false,
          })
          .select("id, full_name, linkedin_url, enrichment_status")
          .maybeSingle();

        if (insertError) {
          log.warn("contact_insert_error", {
            error: insertError.message,
            code: (insertError as { code?: string }).code ?? null,
            name: fullName,
            linkedin: socialLink,
          });
        } else if (inserted) {
          insertedContacts.push(inserted as Record<string, unknown>);
        }
      }
    }

    await supabase.from("lusha_search_sessions").update({
      lusha_company_lid: companyInfo.company_lid,
      total_found:    totalFound,
      total_enriched: 0,
      status:         "completed",
      completed_at:   new Date().toISOString(),
    }).eq("id", sessionId);

    if (totalFound > 0) {
      // Item 54: aviso de sinais so vai para quem aceita `signal_notifs`.
      const [destino] = await filtrarPorPreferencia(
        supabase,
        [user.id],
        "signal",
        (erro) => log.warn("notification_pref_lookup_failed", { error: erro.message }),
      );
      if (destino) await supabase.from("notifications").insert({
        user_id: user.id,
        organization_id: organizationId,
        type:    "signal",
        title:   `${totalFound} decisores encontrados para ${input.company_name}`,
        message: `Lusha encontrou ${totalFound} contatos em ${deptsMapped.length} departamento(s). Prontos para enriquecimento via LeadContact.`,
        metadata: {
          deep_link:   "/?view=lusha&tab=history",
          session_id:  sessionId,
          company:     input.company_name,
          departments: deptsMapped,
          found:       totalFound,
        },
      });
    }

    // E110: registro do consumo no mesmo ledger que o teto lê.
    await logLushaCreditUsage(
      supabase,
      buildLushaLinhaDeUso({
        organizationId,
        userId: user.id,
        operation: "search_contacts",
        endpoint: "lusha-search",
        companyName: input.company_name,
        domain: null,
        sessionId,
        bitrixCardId: input.bitrix_card_id ?? null,
        creditsCharged: 1,
        recordsReturned: totalFound,
        success: true,
        requestId,
        apiVersion: "dashboard",
      }),
      (code, detail) => log.warn("credit_log_failed", { code, detail: String(detail ?? "").slice(0, 200) }),
    );

    const duration = Math.round(performance.now() - start);
    log.info("search_complete", {
      session_id:    sessionId,
      company:       input.company_name,
      total_found:   totalFound,
      departments:   deptsMapped.length,
      duration_ms:   duration,
    });

    await writeExecutionAudit("completed", {
      status: "completed",
      total_found: totalFound,
      company_resolved: companyInfo.name,
      company_lid: companyInfo.company_lid,
      duration_ms: duration,
    });

    return new Response(
      JSON.stringify({
        session_id:           sessionId,
        company_resolved:     companyInfo.name,
        company_lid:          companyInfo.company_lid,
        departments_searched: deptsMapped,
        departments_skipped:  deptsNotFound,
        total_found:          totalFound,
        contacts:             insertedContacts,
        duration_ms:          duration,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );

  } catch (err) {
    const duration = Math.round(performance.now() - start);
    log.error("search_failed", { error: (err as Error).message, session_id: sessionId, duration_ms: duration });

    await supabase.from("lusha_search_sessions").update({
      status:        "error",
      error_message: (err as Error).message,
      completed_at:  new Date().toISOString(),
    }).eq("id", sessionId);

    await writeExecutionAudit("error", {
      status: "error",
      error_message: (err as Error).message,
      duration_ms: duration,
    });

    return respostaDeErro({
      status: 500, codigo: "consulta_falhou",
      mensagem: "Não foi possível concluir a operação.",
      detalheInterno: (err as Error).message, escopo: "lusha-search",
    });;
  }
});
