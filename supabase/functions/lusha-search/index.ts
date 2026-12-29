import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { validarCorpo } from "../_shared/contrato.ts";
import { CorpoBusca } from "./schema.ts";
import { resolveDepartments, findPtLabelForEn } from "../_shared/departmentMap.ts";
import { noteRateLimitSuccess, withinFailOpenTolerance } from "../_shared/api-rate-limit.ts";
import { filtrarPorPreferencia } from "../_shared/notification-preferences.ts";
import { corsPara } from "../_shared/cors.ts";
import { CookieVaultUnavailable, CookieNotReady } from "../_shared/cookies.ts";
import { limparDadoPessoalProfundo } from "../_shared/limpar-dado-pessoal.ts";
import {
  searchCompanyByName,
  searchDecisors,
  newSessionId,
  type LushaSearchContact,
} from "../_shared/lusha-client.ts";

// ── Quota diária por usuário (server-side) ──
const DAILY_SEARCH_QUOTA = Number(Deno.env.get("LUSHA_DAILY_QUOTA") ?? "50");

// ── CORS: usa o helper compartilhado (`corsPara`), que já conhece as origens
// do projeto. Antes esta função mantinha a própria lista (I05-L7 / E087).
function getCorsHeaders(req: Request) {
  return corsPara(req);
}

// ── Structured Logger ──
function createLogger(requestId: string) {
  const base = { function: "lusha-search", request_id: requestId };
  // E178: a limpeza de dado pessoal vale para a mensagem e para os extras.
  // O corpo do log fica inline (e nao numa funcao auxiliar) porque o guard
  // de CI reconhece `console.log(JSON.stringify(` como log estruturado.
  const montar = (level: string, msg: string, d?: Record<string, unknown>) =>
    limparDadoPessoalProfundo({ ...base, level, msg, ...d, ts: new Date().toISOString() });
  return {
    info:  (msg: string, d?: Record<string, unknown>) =>
      console.log(JSON.stringify(montar("info", msg, d))),
    warn:  (msg: string, d?: Record<string, unknown>) =>
      console.warn(JSON.stringify(montar("warn", msg, d))),
    error: (msg: string, d?: Record<string, unknown>) =>
      console.error(JSON.stringify(montar("error", msg, d))),
  };
}

// DEPT_MAP e resolveDepartments movidos para ../_shared/departmentMap.ts
// (P2-15: single source of truth entre Edge Function e front-end)

async function resolveCompanyLid(
  companyName: string,
  log: ReturnType<typeof createLogger>
): Promise<{ name: string; company_lid: string } | null> {
  // Cliente unico da Lusha (I05-L7 / E087): mesma URL, cabecalhos, prazo e
  // leitura de erro do Oraculo.
  try {
    const empresas = await searchCompanyByName(companyName);
    const primeira = empresas[0];
    return primeira ? { name: primeira.name, company_lid: String(primeira.companyLid) } : null;
  } catch (err) {
    log.error("lusha_company_resolve_exception", {
      error: (err as Error).message,
      company: companyName,
    });
    return null;
  }
}

async function searchContacts(
  companyInfo: { name: string; company_lid: string },
  departmentEn: string,
  sessionSize: number,
  log: ReturnType<typeof createLogger>,
): Promise<LushaSearchContact[]> {
  // Cliente unico da Lusha (I05-L7 / E087): repete e abre o disjuntor como no
  // Oraculo. A falha continua devolvendo lista vazia: um departamento sem
  // resultado nao derruba a busca inteira.
  try {
    const resultado = await searchDecisors({
      companyName: companyInfo.name,
      companyLid: companyInfo.company_lid,
      departmentsEn: [departmentEn],
      size: sessionSize,
      sessionId: newSessionId(),
    });
    log.info("lusha_search_result", {
      dept: departmentEn,
      total: resultado.total,
      returned: resultado.contacts.length,
    });
    return resultado.contacts;
  } catch (err) {
    log.error("lusha_search_exception", {
      error: (err as Error).message,
      dept: departmentEn,
    });
    return [];
  }
}


serve(async (req) => {
  const requestId = crypto.randomUUID();
  const log = createLogger(requestId);
  const corsHeaders = getCorsHeaders(req);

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
          },
          result: extra,
        },
      });
    } catch (e) {
      log.warn("audit_log_write_failed", { error: (e as Error).message });
    }
  };

  try {
    // O cookie e lido pelo cliente unico da Lusha (`_shared/lusha-client.ts`).
    // Se ele faltar ou estiver vencido, a chamada abaixo lanca e o `catch` desta
    // funcao responde 503 com a mesma mensagem de antes.
    const companyInfo = await resolveCompanyLid(input.company_name, log);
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
        input.session_size,
        log
      );

      totalFound += contacts.length;

      const deptPt = findPtLabelForEn(deptEn, input.departments);

      for (const contact of contacts) {
        // O cliente compartilhado ja normaliza os campos da Lusha.
        const socialLink = contact.linkedinUrl || null;
        const fullName   = contact.fullName;
        const jobTitle   = contact.jobTitle || null;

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
            raw_lusha_payload: contact.raw,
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
    const mensagem = (err as Error).message;
    log.error("search_failed", { error: mensagem, session_id: sessionId, duration_ms: duration });

    // Cookie do cofre ausente ou vencido tem resposta propria: e falha de
    // configuracao, nao defeito da busca. Antes a checagem era feita aqui;
    // agora o erro vem do cliente unico da Lusha.
    const erroDeCookie =
      err instanceof CookieVaultUnavailable ||
      err instanceof CookieNotReady ||
      /cookie/i.test(mensagem);

    if (erroDeCookie) {
      await supabase.from("lusha_search_sessions").update({
        status: "error",
        error_message: "Lusha cookie not available or unhealthy. Check cookies_health_dashboard.",
        completed_at: new Date().toISOString(),
      }).eq("id", sessionId);

      await writeExecutionAudit("error", {
        status: "error",
        error_message: mensagem,
        duration_ms: duration,
      });

      return new Response(
        JSON.stringify({
          error: "Lusha cookie unavailable",
          session_id: sessionId,
          hint: "Update cookie at supabase.atomicabr.com.br → cookies_config where servico=lusha",
        }),
        { status: 503, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    await supabase.from("lusha_search_sessions").update({
      status:        "error",
      error_message: mensagem,
      completed_at:  new Date().toISOString(),
    }).eq("id", sessionId);

    await writeExecutionAudit("error", {
      status: "error",
      error_message: mensagem,
      duration_ms: duration,
    });

    return new Response(
      JSON.stringify({ error: mensagem, session_id: sessionId }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
