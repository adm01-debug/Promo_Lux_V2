import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { fetchComPrazo, PRAZOS_MS, TempoLimiteExcedidoError } from "../_shared/fetch-timeout.ts";
import {
  buildLushaLinhaDeUso,
  logLushaCreditUsage,
} from "../_shared/lusha-credit-log.ts";
import {
  budgetRefusalMessage,
  budgetRefusalStatus,
  checkOrgCreditBudget,
} from "../_shared/org-credit-budget.ts";
import { CABECALHOS_SDK } from "../_shared/cors.ts";

const LUSHA_API_KEY = Deno.env.get("LUSHA_API_KEY") ?? "";
const LUSHA_API_URL = "https://api.lusha.com/v3/contacts/decision-makers";
// Registro de consumo: valores aceitos por `lusha_credit_usage_log`
// (CHECK `lusha_credit_usage_log_operation_check` permite `decision_makers`).
const LUSHA_DM_ENDPOINT = "/v3/contacts/decision-makers";
const LUSHA_DM_OPERATION = "decision_makers";
const LUSHA_DM_API_VERSION = "v3";
const FUNCTION_NAME = "lusha-decision-makers";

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
function corsHeadersFor(req: Request) {
  const origin = req.headers.get("Origin") ?? "";
  const allowed = ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0];
  return {
    "Access-Control-Allow-Origin": allowed,
    "Access-Control-Allow-Headers": `${CABECALHOS_SDK}, x-correlation-id`,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
}
// ── Logger estruturado (JSON em stdout — consumido pelo Edge Function Logs) ──
type LogLevel = "debug" | "info" | "warn" | "error";
function log(level: LogLevel, correlationId: string, event: string, fields: Record<string, unknown> = {}) {
  const line = JSON.stringify({
    ts: new Date().toISOString(),
    level,
    fn: FUNCTION_NAME,
    correlation_id: correlationId,
    event,
    ...fields,
  });
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.log(line);
}

// ── Helpers de normalização defensiva para payload V3 parcial ──
const str = (v: unknown): string | null =>
  typeof v === "string" && v.trim().length > 0 ? v : null;
const num = (v: unknown): number | null =>
  typeof v === "number" && Number.isFinite(v) ? v : null;
const arrStr = (v: unknown): string[] =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === "string" && x.length > 0) : [];
const bool = (v: unknown): boolean => v === true;

// ── Shapes de payload externo (Lusha V3 é parcial/opcional em quase tudo) ──
// Formato já normalizado, usado tanto na saída de `decisionMakers` quanto no
// cache (raw_lusha_payload grava exatamente este objeto — ver bloco de
// persistência mais abaixo).
interface NormalizedDecisionMaker {
  id?: string | null;
  firstName?: string | null;
  lastName?: string | null;
  fullName?: string | null;
  jobTitle?: string | null;
  departments?: string[];
  seniority?: string | null;
  company?: string | null;
  companyId?: string | null;
  location?: string | null;
  linkedin?: string | null;
  hasEmail?: boolean;
  hasPhone?: boolean;
  emailCredits?: number;
  phoneCredits?: number;
  linkedinFollowersCount?: number | null;
  linkedinConnectionsCount?: number | null;
  linkedinSkills?: string[];
  linkedinCertifications?: string[];
  linkedinCourses?: string[];
  linkedinAwards?: string[];
  xUrl?: string | null;
}

// Payload cru retornado pela API Lusha V3 (estrutura aninhada e opcional).
interface LushaRawDecisionMaker {
  id?: string;
  firstName?: string;
  lastName?: string;
  jobTitle?: { title?: string; departments?: string[]; seniority?: string };
  company?: { name?: string };
  location?: { country?: string };
  socialLinks?: { linkedin?: string; xUrl?: string };
  has?: string[];
  canReveal?: Array<{ field?: string; credits?: number }>;
  linkedinFollowersCount?: number;
  linkedinConnectionsCount?: number;
  linkedinSkills?: string[];
  linkedinCertifications?: string[];
  linkedinCourses?: string[];
  linkedinAwards?: string[];
}

interface LushaRawItem {
  domain?: string;
  clientReferenceId?: string;
  error?: { code?: string };
  companyId?: string;
  company?: {
    companyType?: string;
    linkedinFollowers?: number;
    emailDomain?: string;
    lushaPopularityTier?: string;
    companyLocations?: unknown[];
  };
  decisionMakers?: LushaRawDecisionMaker[];
}

interface LushaApiResponse {
  requestId?: string | null;
  results?: LushaRawItem[];
}

// Linha de public.lusha_contacts conforme o `.select(...)` do cache lookup.
interface CachedContactRow {
  lusha_company_name: string;
  lusha_company_lid: string | null;
  company_type: string | null;
  company_linkedin_followers: number | null;
  company_email_domain: string | null;
  company_locations: unknown[] | null;
  lusha_popularity_tier: string | null;
  raw_lusha_payload: NormalizedDecisionMaker | null;
  linkedin_url: string | null;
  linkedin_followers_count: number | null;
  linkedin_connections_count: number | null;
  linkedin_skills: string[] | null;
  linkedin_certifications: string[] | null;
  linkedin_courses: string[] | null;
  linkedin_awards: string[] | null;
  x_url: string | null;
  created_at: string;
}

interface NormalizedResultItem {
  domain: string;
  companyId: string | null;
  companyType?: string | null;
  companyLinkedinFollowers?: number | null;
  companyEmailDomain?: string | null;
  lushaPopularityTier?: string | null;
  companyLocations?: unknown[];
  clientReferenceId: string | null;
  total: number;
  decisionMakers: NormalizedDecisionMaker[];
  error?: string;
  fromCache?: boolean;
  cachedAt?: string;
}

serve(async (req) => {
  // CORS por request — local ao closure, nunca compartilhado entre requests
  // concorrentes no mesmo isolate (um `let` de módulo reatribuído por
  // request permitiria uma resposta sair com o Allow-Origin de outra).
  const cors = corsHeadersFor(req);
  /**
   * Resposta de erro desta função. Etapa 180 (achado G22-6): `detail` serve
   * SÓ para devolver ao chamador aquilo que ele mesmo mandou (ex.: quais
   * domínios foram recusados). Detalhe interno — mensagem de exceção, corpo de
   * resposta da Lusha, host de destino — vai para o `log` com o mesmo
   * `correlation_id`, nunca para o corpo.
   */
  function errorResponse(
    correlationId: string,
    status: number,
    code: string,
    message: string,
    detail?: unknown
  ) {
    return new Response(
      JSON.stringify({
        error: { code, message, detail: detail ?? null },
        correlation_id: correlationId,
      }),
      { status, headers: { ...cors, "Content-Type": "application/json" } }
    );
  }

  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: cors });
  }

  const correlationId =
    req.headers.get("x-correlation-id") ?? crypto.randomUUID();
  const startedAt = Date.now();
  const warnings: Array<{ scope: string; reason: string; ref?: string }> = [];

  // ── Autenticação obrigatória (antes de qualquer chamada paga) ──────────
  const authHeader = req.headers.get("Authorization") ?? "";
  if (!authHeader.toLowerCase().startsWith("bearer ")) {
    log("warn", correlationId, "unauthorized_no_bearer");
    return errorResponse(correlationId, 401, "unauthorized", "Missing Bearer token");
  }
  const SUPABASE_URL_ENV = Deno.env.get("SUPABASE_URL") ?? "";
  const SUPABASE_ANON_ENV = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
  if (!SUPABASE_URL_ENV || !SUPABASE_ANON_ENV) {
    return errorResponse(correlationId, 500, "server_misconfigured", "Supabase env ausente");
  }
  const authClient = createClient(SUPABASE_URL_ENV, SUPABASE_ANON_ENV, {
    global: { headers: { Authorization: authHeader } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: userData, error: userErr } = await authClient.auth.getUser();
  if (userErr || !userData?.user) {
    log("warn", correlationId, "unauthorized_invalid_token", { detail: userErr?.message });
    return errorResponse(correlationId, 401, "unauthorized", "Invalid or expired token");
  }
  const userId = userData.user.id;

  // Cliente service_role: a RPC de teto de credito e as tabelas de consumo so
  // respondem a service_role.
  const SUPABASE_SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  const admin = SUPABASE_SERVICE_ROLE
    ? createClient(SUPABASE_URL_ENV, SUPABASE_SERVICE_ROLE, {
        auth: { persistSession: false },
      })
    : null;

  // ── Resolver a organização do usuário ──
  // Aceita organization_id opcional no body (para suporte futuro a multi-org),
  // Aceita organization_id opcional no body (para multi-org), mas SO se o
  // usuario for membro dela. Antes o valor era aceito direto: um usuario
  // autenticado de qualquer organizacao disparava chamada paga da Lusha na
  // conta de outra organizacao passando o organization_id dela no corpo.
  let organizationId: string | null = null;
  let organizationIdPedida: string | null = null;
  try {
    const rawBody = await req.clone().json();
    if (rawBody?.organization_id && typeof rawBody.organization_id === 'string') {
      organizationIdPedida = rawBody.organization_id;
    }
  } catch { /* body ja foi lido ou invalido: ignora */ }

  if (organizationIdPedida) {
    const { data: vinculo, error: vincErr } = await authClient
      .from("organization_members")
      .select("organization_id")
      .eq("user_id", userId)
      .eq("organization_id", organizationIdPedida)
      .maybeSingle();
    if (vincErr) {
      log("error", correlationId, "membership_check_failed", { detail: vincErr.message });
      return errorResponse(correlationId, 500, "membership_check_failed", "Falha ao validar organizacao");
    }
    if (!vinculo) {
      log("warn", correlationId, "organization_forbidden", { organization_id: organizationIdPedida });
      return errorResponse(correlationId, 403, "organization_forbidden", "Usuario nao pertence a organizacao informada");
    }
    organizationId = vinculo.organization_id;
  }

  if (!organizationId) {
    const { data: membership, error: memErr } = await authClient
      .from("organization_members")
      .select("organization_id")
      .eq("user_id", userId)
      .order("created_at", { ascending: true })
      .limit(1)
      .maybeSingle();
    if (memErr || !membership) {
      log("error", correlationId, "no_organization", { detail: memErr?.message });
      return errorResponse(correlationId, 403, "no_organization", "Usuário não pertence a nenhuma organização");
    }
    organizationId = membership.organization_id;
  }

  // `organizationId` permanece `string | null` para o compilador porque é
  // atribuído dentro dos blocos acima; ambos já devolvem 403 sem organização.
  // Guarda explícita para propagar o narrowing ao `try` abaixo.
  const orgId = organizationId;
  if (!orgId) {
    return errorResponse(correlationId, 403, "no_organization", "Usuário não pertence a nenhuma organização");
  }

  let body: Record<string, unknown> | null;
  try {
    try {
      body = await req.json();
    } catch (e) {
      log("warn", correlationId, "invalid_json_body", { detail: (e as Error).message });
      return errorResponse(correlationId, 400, "invalid_json", "Body inválido: JSON esperado");
    }

    const {
      domains,
      bitrix_card_id,
      cache_ttl_hours,
      force_refresh,
      company_linkedin_url,
    } = body ?? {};
    const companyLinkedinUrl = str(company_linkedin_url);
    const bitrixCardId = str(bitrix_card_id);
    if (!Array.isArray(domains) || domains.length === 0) {
      return errorResponse(correlationId, 400, "missing_domains", "Campo 'domains' obrigatório (array não vazio)");
    }
    const cleanDomains = Array.from(
      new Set(
        domains
          .filter((d: unknown) => typeof d === "string" && d.trim().length > 0)
          .map((d: string) =>
            d
              .toLowerCase()
              .trim()
              .replace(/^https?:\/\//i, "")
              .replace(/^www\./i, "")
              .split("/")[0]
              .split("?")[0]
              .split("#")[0]
          )
      )
    );
    if (cleanDomains.length === 0) {
      return errorResponse(correlationId, 400, "empty_domains", "Nenhum domínio válido informado");
    }

    // Rejeita domínios de LinkedIn ou redes sociais — a API V3 espera o domínio corporativo.
    const SOCIAL_BLOCKLIST = /(^|\.)(linkedin|facebook|instagram|twitter|x|tiktok|youtube)\.com$/i;
    const blocked = cleanDomains.filter((d) => SOCIAL_BLOCKLIST.test(d));
    if (blocked.length > 0) {
      log("warn", correlationId, "blocked_social_domain", { blocked });
      return errorResponse(
        correlationId,
        400,
        "invalid_domain",
        blocked.some((d) => /linkedin\.com$/i.test(d))
          ? "Domínio inválido: informe o site oficial da empresa, não a URL do LinkedIn."
          : "Redes sociais não são aceitas — informe o domínio do site oficial da empresa.",
        { blocked }
      );
    }

    // Formato básico de domínio (precisa ter TLD)
    const DOMAIN_RE = /^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/;
    const malformed = cleanDomains.filter((d) => !DOMAIN_RE.test(d) || d.length > 253);
    if (malformed.length > 0) {
      log("warn", correlationId, "malformed_domain", { malformed });
      return errorResponse(
        correlationId,
        400,
        "invalid_domain_format",
        "Formato inválido. Use apenas o domínio (ex.: natura.com.br).",
        { malformed }
      );
    }

    const ttlHours = Math.min(Math.max(num(cache_ttl_hours) ?? 24, 0), 720); // 0 desativa, teto 30 dias
    const skipCache = bool(force_refresh) || ttlHours === 0;

    log("info", correlationId, "request_received", {
      domains: cleanDomains.length,
      bitrix_card_id: bitrixCardId,
      cache_ttl_hours: ttlHours,
      force_refresh: skipCache,
    });

    // ── Cliente Supabase autenticado (reusado do bloco de auth acima) ──
    const supabase = authClient;

    // ── Chave Lusha configurada? ──────────────────────────────────────────
    if (!LUSHA_API_KEY) {
      log("error", correlationId, "lusha_not_configured");
      return errorResponse(
        correlationId,
        503,
        "lusha_not_configured",
        "LUSHA_API_KEY não configurada nas secrets do projeto."
      );
    }

    // ── 2. Cache lookup em public.lusha_contacts (por domínio + org via RLS) ──
    const cachedResults: NormalizedResultItem[] = [];
    const cacheHitDomains = new Set<string>();
    const cacheStats = { hits: 0, misses: 0, checked: 0 };

    if (supabase && !skipCache) {
      const sinceIso = new Date(Date.now() - ttlHours * 3_600_000).toISOString();
      try {
        const { data: cachedRows, error: cacheErr } = await supabase
          .from("lusha_contacts")
          .select(
            "lusha_company_name, lusha_company_lid, company_type, company_linkedin_followers, company_email_domain, company_locations, lusha_popularity_tier, raw_lusha_payload, linkedin_url, linkedin_followers_count, linkedin_connections_count, linkedin_skills, linkedin_certifications, linkedin_courses, linkedin_awards, x_url, created_at"
          )
          .in("lusha_company_name", cleanDomains)
          .gte("created_at", sinceIso);

        if (cacheErr) {
          log("warn", correlationId, "cache_lookup_failed", { detail: cacheErr.message });
        } else if (cachedRows && cachedRows.length > 0) {
          // Agrupa por domínio
          const byDomain = new Map<string, CachedContactRow[]>();
          for (const row of cachedRows as unknown as CachedContactRow[]) {
            const d = row.lusha_company_name;
            if (!byDomain.has(d)) byDomain.set(d, []);
            byDomain.get(d)!.push(row);
          }

          for (const [domain, rows] of byDomain.entries()) {
            const head = rows[0];
            const decisionMakers = rows.map((row: CachedContactRow) => {
              // Prefere o payload cru quando disponível (contém todos os campos V3)
              const dm: Partial<NormalizedDecisionMaker> =
                row.raw_lusha_payload && typeof row.raw_lusha_payload === "object"
                  ? row.raw_lusha_payload
                  : {};
              return {
                id: str(dm.id),
                firstName: str(dm.firstName),
                lastName: str(dm.lastName),
                fullName: str(dm.fullName) ?? (`${dm.firstName ?? ""} ${dm.lastName ?? ""}`.trim() || null),
                jobTitle: str(dm.jobTitle) ?? "",
                departments: arrStr(dm.departments),
                seniority: str(dm.seniority) ?? "",
                company: str(dm.company) ?? "",
                companyId: str(head.lusha_company_lid),
                location: str(dm.location) ?? "",
                linkedin: str(row.linkedin_url) ?? "",
                hasEmail: bool(dm.hasEmail),
                hasPhone: bool(dm.hasPhone),
                emailCredits: num(dm.emailCredits) ?? 0,
                phoneCredits: num(dm.phoneCredits) ?? 0,
                linkedinFollowersCount: num(row.linkedin_followers_count),
                linkedinConnectionsCount: num(row.linkedin_connections_count),
                linkedinSkills: arrStr(row.linkedin_skills),
                linkedinCertifications: arrStr(row.linkedin_certifications),
                linkedinCourses: arrStr(row.linkedin_courses),
                linkedinAwards: arrStr(row.linkedin_awards),
                xUrl: str(row.x_url),
              };
            });

            cachedResults.push({
              domain,
              companyId: str(head.lusha_company_lid),
              companyType: str(head.company_type),
              companyLinkedinFollowers: num(head.company_linkedin_followers),
              companyEmailDomain: str(head.company_email_domain),
              lushaPopularityTier: str(head.lusha_popularity_tier),
              companyLocations: Array.isArray(head.company_locations)
                ? head.company_locations
                : [],
              clientReferenceId: null,
              total: decisionMakers.length,
              decisionMakers,
              fromCache: true,
              cachedAt: head.created_at,
            });
            cacheHitDomains.add(domain);
          }
        }
      } catch (cacheThrow) {
        log("warn", correlationId, "cache_exception", { detail: (cacheThrow as Error).message });
      }
    }

    const pendingDomains = cleanDomains.filter((d) => !cacheHitDomains.has(d));
    cacheStats.checked = cleanDomains.length;
    cacheStats.hits = cacheHitDomains.size;
    cacheStats.misses = pendingDomains.length;

    log("info", correlationId, "cache_summary", cacheStats);

    // Se tudo veio do cache, pula Lusha por completo
    let data: LushaApiResponse = { requestId: null, results: [] };
    if (pendingDomains.length > 0) {
      // Teto de credito da organizacao. A Lusha cobra por dominio consultado;
      // sem esta checagem o teto configurado em "Lusha > Consumo de creditos"
      // nunca era conferido. Fail-closed: falha de verificacao tambem recusa,
      // porque o custo e real.
      const orcamento = await checkOrgCreditBudget(
        admin,
        { organizationId: orgId, provider: "lusha", units: pendingDomains.length },
        (code, detail) =>
          log("warn", correlationId, "credit_budget_check_failed", { code, detail }),
      );
      if (!orcamento.allowed) {
        return errorResponse(
          correlationId,
          budgetRefusalStatus(orcamento),
          "credit_budget_exceeded",
          budgetRefusalMessage(orcamento),
        );
      }
      const companies = pendingDomains.map((domain, idx) => ({
        domain,
        clientReferenceId: bitrixCardId ? `${bitrixCardId}-${idx}` : `req-${idx}`,
      }));

      // ── 3. Chamada Lusha V3 (apenas domínios sem cache) ──
      let lushaResp: Response;
      try {
        lushaResp = await fetchComPrazo(LUSHA_API_URL, {
          method: "POST",
          headers: {
            "x-api-key": LUSHA_API_KEY,
            "Content-Type": "application/json",
            "Accept": "application/json",
          },
          body: JSON.stringify({ companies }),
        }, { prazoMs: PRAZOS_MS.enriquecimento, rotulo: "Lusha decision makers" });
      } catch (fetchErr) {
        // Desistência por prazo tem código próprio: a chamada é paga e o
        // registro precisa separar "não respondeu a tempo" de "inalcançável".
        if (fetchErr instanceof TempoLimiteExcedidoError) {
          log("error", correlationId, "lusha_timeout", { prazo_ms: fetchErr.prazoMs, dominios: pendingDomains.length });
          return errorResponse(correlationId, 504, "lusha_timeout", "Lusha não respondeu no prazo");
        }
        log("error", correlationId, "lusha_fetch_failed", { detail: (fetchErr as Error).message });
        return errorResponse(correlationId, 502, "lusha_unreachable", "Falha ao contatar Lusha");
      }

      if (!lushaResp.ok) {
        const errText = await lushaResp.text().catch(() => "");
        // ── Rate limit dedicado: extrai Retry-After (segundos ou HTTP date) ──
        if (lushaResp.status === 429) {
          const retryAfterHeader = lushaResp.headers.get("retry-after");
          let retryAfterSeconds: number | null = null;
          if (retryAfterHeader) {
            const asInt = parseInt(retryAfterHeader, 10);
            if (Number.isFinite(asInt) && asInt >= 0) {
              retryAfterSeconds = asInt;
            } else {
              const asDate = Date.parse(retryAfterHeader);
              if (!Number.isNaN(asDate)) {
                retryAfterSeconds = Math.max(0, Math.ceil((asDate - Date.now()) / 1000));
              }
            }
          }
          if (retryAfterSeconds == null) retryAfterSeconds = 60; // fallback amigável
          log("warn", correlationId, "lusha_rate_limited", {
            status: 429,
            retry_after_seconds: retryAfterSeconds,
            detail: errText.slice(0, 300),
          });
          return new Response(
            JSON.stringify({
              error: {
                code: "lusha_rate_limited",
                message: `Limite de requisições da Lusha atingido. Aguarde ${retryAfterSeconds}s antes de tentar novamente.`,
                detail: { retry_after_seconds: retryAfterSeconds, raw: errText.slice(0, 300) },
              },
              retry_after_seconds: retryAfterSeconds,
              correlation_id: correlationId,
            }),
            {
              status: 429,
              headers: {
                ...cors,
                "Content-Type": "application/json",
                "Retry-After": String(retryAfterSeconds),
              },
            }
          );
        }
        log("error", correlationId, "lusha_error_status", {
          status: lushaResp.status,
          detail: errText.slice(0, 500),
        });
        // `errText` é o corpo cru da Lusha: já está no log acima, truncado,
        // com a mesma correlação. Devolvê-lo entregaria ao cliente o formato
        // interno do fornecedor (etapa 180).
        return errorResponse(
          correlationId,
          lushaResp.status,
          "lusha_api_error",
          `Lusha retornou status ${lushaResp.status}`
        );
      }

      try {
        data = (await lushaResp.json()) as LushaApiResponse;
      } catch (e) {
        log("error", correlationId, "lusha_invalid_json", { detail: (e as Error).message });
        return errorResponse(correlationId, 502, "lusha_invalid_json", "Resposta Lusha não é JSON válido");
      }
    } else {
      log("info", correlationId, "cache_full_hit_skipping_lusha", {});
    }

    // ── 3. Normalização defensiva por item / DM (tolerante a nulls V3) ──
    const results: NormalizedResultItem[] = [];
    const rawResults = Array.isArray(data?.results) ? data.results : [];

    for (const item of rawResults) {
      const itemDomain = str(item?.domain) ?? "unknown";

      if (item?.error) {
        warnings.push({
          scope: "company",
          reason: str(item?.error?.code) ?? "lusha_item_error",
          ref: itemDomain,
        });
        results.push({
          domain: itemDomain,
          companyId: str(item?.companyId),
          clientReferenceId: str(item?.clientReferenceId),
          total: 0,
          error: str(item?.error?.code) ?? "unknown_error",
          decisionMakers: [],
        });
        continue;
      }

      const rawDMs = Array.isArray(item?.decisionMakers) ? item.decisionMakers : [];
      const decisionMakers: NormalizedDecisionMaker[] = [];

      for (const dm of rawDMs) {
        try {
          if (!dm || typeof dm !== "object") {
            warnings.push({ scope: "dm", reason: "not_object", ref: itemDomain });
            continue;
          }
          const firstName = str(dm.firstName) ?? "";
          const lastName = str(dm.lastName) ?? "";
          const fullName = `${firstName} ${lastName}`.trim();
          if (!fullName) {
            warnings.push({ scope: "dm", reason: "missing_name", ref: str(dm.id) ?? itemDomain });
          }

          const canReveal = Array.isArray(dm.canReveal) ? dm.canReveal : [];
          const hasArr = Array.isArray(dm.has) ? dm.has : [];

          decisionMakers.push({
            id: str(dm.id),
            firstName: firstName || null,
            lastName: lastName || null,
            fullName: fullName || null,
            jobTitle: str(dm.jobTitle?.title) ?? "",
            departments: arrStr(dm.jobTitle?.departments),
            seniority: str(dm.jobTitle?.seniority) ?? "",
            company: str(dm.company?.name) ?? "",
            companyId: str(item?.companyId),
            location: str(dm.location?.country) ?? "",
            linkedin: str(dm.socialLinks?.linkedin) ?? "",
            hasEmail: hasArr.includes("emails"),
            hasPhone: hasArr.includes("phones"),
            emailCredits:
              num(canReveal.find((r) => r?.field === "emails")?.credits) ?? 0,
            phoneCredits:
              num(canReveal.find((r) => r?.field === "phones")?.credits) ?? 0,
            linkedinFollowersCount: num(dm.linkedinFollowersCount),
            linkedinConnectionsCount: num(dm.linkedinConnectionsCount),
            linkedinSkills: arrStr(dm.linkedinSkills),
            linkedinCertifications: arrStr(dm.linkedinCertifications),
            linkedinCourses: arrStr(dm.linkedinCourses),
            linkedinAwards: arrStr(dm.linkedinAwards),
            xUrl: str(dm.socialLinks?.xUrl),
          });
        } catch (mapErr) {
          warnings.push({
            scope: "dm",
            reason: `map_failed:${(mapErr as Error).message}`,
            ref: str(dm?.id) ?? itemDomain,
          });
        }
      }

      results.push({
        domain: itemDomain,
        companyId: str(item?.companyId),
        companyType: str(item?.company?.companyType),
        companyLinkedinFollowers: num(item?.company?.linkedinFollowers),
        companyEmailDomain: str(item?.company?.emailDomain),
        lushaPopularityTier: str(item?.company?.lushaPopularityTier),
        companyLocations: Array.isArray(item?.company?.companyLocations)
          ? item.company.companyLocations
          : [],
        clientReferenceId: str(item?.clientReferenceId),
        total: decisionMakers.length,
        decisionMakers,
      });
    }

    // ── Merge: resultados frescos + cache ──
    for (const cached of cachedResults) {
      results.push(cached);
    }

    const totalDMs = results.reduce(
      (acc, r) => acc + (r.decisionMakers?.length || 0),
      0
    );
    log("info", correlationId, "normalization_done", {
      companies: results.length,
      total_decision_makers: totalDMs,
      warnings: warnings.length,
      from_cache: cachedResults.length,
    });

    // ── 4. Persistência em public.lusha_contacts (apenas resultados frescos) ──
    const persistence: {
      attempted: number;
      upserted: number;
      skipped: number;
      errors: string[];
    } = { attempted: 0, upserted: 0, skipped: 0, errors: [] };

    if (supabase) {
      try {
        const rows: Record<string, unknown>[] = [];
        for (const r of results) {
          if (r.error || r.fromCache) continue; // não regrava cache
          for (const dm of r.decisionMakers) {
            persistence.attempted++;
            const linkedin = dm.linkedin;
            if (!linkedin) {
              persistence.skipped++;
              continue;
            }
            rows.push({
              lusha_company_name: r.domain,
              user_id: userId,
              organization_id: organizationId,
              lusha_company_lid: r.companyId ?? null,
              full_name:
                dm.fullName ||
                `${dm.firstName ?? ""} ${dm.lastName ?? ""}`.trim() ||
                "Desconhecido",
              job_title: dm.jobTitle || null,
              department_en: dm.departments?.[0] ?? null,
              seniority: dm.seniority || null,
              linkedin_url: linkedin,
              // "pending_enrichment" (não "pending") — valor padronizado em
              // toda a base pela mesma migração/commit que introduziu o
              // índice parcial em enrichment_status = 'pending_enrichment'.
              enrichment_status: "pending_enrichment",
              bitrix_card_id: bitrixCardId,
              confidence_score: 60,
              raw_lusha_payload: dm,
              linkedin_followers_count: dm.linkedinFollowersCount as number | null,
              linkedin_connections_count: dm.linkedinConnectionsCount as number | null,
              linkedin_skills: (dm.linkedinSkills as string[])?.length ? dm.linkedinSkills : null,
              linkedin_certifications: (dm.linkedinCertifications as string[])?.length
                ? dm.linkedinCertifications
                : null,
              linkedin_courses: (dm.linkedinCourses as string[])?.length ? dm.linkedinCourses : null,
              linkedin_awards: (dm.linkedinAwards as string[])?.length ? dm.linkedinAwards : null,
              x_url: (dm.xUrl as string) ?? null,
              company_locations: (r.companyLocations as unknown[])?.length ? r.companyLocations : null,
              company_type: (r.companyType as string) ?? null,
              company_linkedin_followers: r.companyLinkedinFollowers as number | null,
              company_email_domain: (r.companyEmailDomain as string) ?? null,
              company_linkedin_url: companyLinkedinUrl,
              lusha_popularity_tier: (r.lushaPopularityTier as string) ?? null,
            });
          }
        }

        if (rows.length > 0) {
          const { error: upsertErr, count } = await supabase
            .from("lusha_contacts")
            .upsert(rows, {
              onConflict: "organization_id,linkedin_public_id",
              ignoreDuplicates: false,
              count: "exact",
            });
          if (upsertErr) {
            log("error", correlationId, "persistence_upsert_failed", {
              detail: upsertErr.message,
              rows: rows.length,
            });
            persistence.errors.push(upsertErr.message);
          } else {
            persistence.upserted = count ?? rows.length;
            log("info", correlationId, "persistence_ok", {
              upserted: persistence.upserted,
              skipped: persistence.skipped,
              attempted: persistence.attempted,
            });
          }
        }
      } catch (persistErr) {
        log("error", correlationId, "persistence_exception", {
          detail: (persistErr as Error).message,
        });
        persistence.errors.push((persistErr as Error).message);
      }
    } else {
      log("warn", correlationId, "no_auth_header", {});
      persistence.errors.push("no_auth_header_skipping_persistence");
    }

    const durationMs = Date.now() - startedAt;

    // ── 5. Consumo de crédito (lusha_credit_usage_log) ──
    // Antes desta gravação o Oráculo chamava a API paga e devolvia
    // `creditsCharged: 0` fixo: o teto por organização
    // (`checkOrgCreditBudget`, acima) lê esta tabela, então o gasto do
    // decision-makers era invisível para o orçamento. A unidade cobrada é o
    // domínio consultado — mesma unidade usada na checagem do teto
    // (`units: pendingDomains.length`). Domínio servido pelo cache não grava
    // linha, porque não houve chamada paga.
    const linhaDeUso = buildLushaLinhaDeUso({
      organizationId: orgId,
      userId,
      endpoint: LUSHA_DM_ENDPOINT,
      operation: LUSHA_DM_OPERATION,
      apiVersion: LUSHA_DM_API_VERSION,
      bitrixCardId,
      success: true,
      creditsCharged: pendingDomains.length,
      recordsReturned: totalDMs,
      requestId: str(data?.requestId),
    });
    if (linhaDeUso.credits_charged) {
      await logLushaCreditUsage(admin, linhaDeUso, (msg, detail) =>
        log("warn", correlationId, msg, { detail })
      );
    }

    log("info", correlationId, "request_completed", {
      duration_ms: durationMs,
      total_decision_makers: totalDMs,
      persistence,
      cache: cacheStats,
    });

    return new Response(
      JSON.stringify({
        correlation_id: correlationId,
        requestId: str(data?.requestId),
        creditsCharged: linhaDeUso.credits_charged ?? pendingDomains.length,
        duration_ms: durationMs,
        results,
        totalDecisionMakers: totalDMs,
        warnings,
        persistence,
        cache: {
          ...cacheStats,
          ttl_hours: ttlHours,
          force_refresh: skipCache,
        },
      }),
      { headers: { ...cors, "Content-Type": "application/json" } }
    );
  } catch (err) {
    log("error", correlationId, "unhandled_exception", {
      detail: (err as Error).message,
      stack: (err as Error).stack?.split("\n").slice(0, 5).join("\n"),
    });
    return errorResponse(
      correlationId,
      500,
      "internal_error",
      "Erro interno na função"
    );
  }
});
