// Public REST API authenticated via X-API-Key header
// Endpoints:
//   GET    /me                  (returns current API key info)
//   GET    /companies?limit=&offset=
//   POST   /companies            (write scope)
//   GET    /companies/:id
//   PATCH  /companies/:id        (write scope)
//   DELETE /companies/:id        (write scope)
//   GET    /deals
//   POST   /deals                (write scope)
//   GET    /stakeholders
//   GET    /events?limit=&after=&table=&action=  (Zapier polling trigger)
//   GET    /events/zapier?after=&table=&action=  (trigger Zapier por linha)
//   GET|POST /events/subscriptions               (REST Hook: Zapier/Make/n8n)
//   DELETE /events/subscriptions/:id             (desinscreve)
//   POST    /webhooks/test                       (entrega de exemplo do "Test trigger")
//   GET    /reports/:relatorio  (summary|funnel|sectors|sources|campaigns|scrapes|workflows)
//
// Gravacoes (POST/PATCH/DELETE) aceitam o cabecalho opcional `Idempotency-Key`:
// o reenvio da MESMA requisicao com a MESMA chave devolve a resposta da
// primeira vez (header `x-idempotency-hit: true`) em vez de criar um segundo
// registro. Sem o cabecalho o comportamento e o de sempre.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";
import {
  noteRateLimitSuccess,
  parseRateLimitDecision,
  retryAfterSeconds,
  withinFailOpenTolerance,
} from "../_shared/api-rate-limit.ts";
import { normalizeCnpj, validateCompanyPayload } from "../_shared/company-validation.ts";
import { getClientIp } from "../_shared/request-ip.ts";
import { logErro } from "../_shared/log-estruturado.ts";
import { corpoDeErro, novaCorrelacao, registrarErroInterno } from "../_shared/erro-resposta.ts";
import { camposDoSchema, type ErroDeCampo } from "../_shared/contrato.ts";
import { respostaDeValidacaoCompat } from "../_shared/contrato-compat.ts";
import {
  resolverVersao,
  type PoliticaDeVersao,
  type VersaoContrato,
} from "../_shared/contrato-versao.ts";
import {
  CorpoAssinaturaDeEvento,
  SCHEMA_POR_TABELA,
} from "./schema.ts";
import { ALLOWED_TABLES, type AllowedTable } from "./index-constants.ts";
import { PUBLIC_API_SPEC } from "./openapi.ts";
import { RELATORIOS, gerarRelatorio, type Relatorio } from "./reports.ts";

// Origem `*` e intencional: API publica autenticada por X-API-Key, sem cookie e sem
// sessao de navegador. Endurecer aqui quebraria integracao servidor-a-servidor.
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-api-key, x-client-info, apikey, content-type, idempotency-key",
  "Access-Control-Allow-Methods": "GET, POST, PATCH, DELETE, OPTIONS",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

async function sha256Hex(input: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

// Gap G4: o teto por hora deixou de ser constante da edge e passou a ser do
// PLANO da organizacao (`public.api_org_quota`: override > plano > 600). A edge
// chama `authenticate_api_key` sem `_limit` para o banco decidir; o fallback de
// 600 continua no caminho legado (instancia sem `authenticate_api_key`).


// Lixeira (ADR-008): `companies` e `deals` tem `deleted_at`; `stakeholders`
// nao tem a coluna. A API publica so exclui o que da para mandar para a
// lixeira — apagar stakeholder em definitivo com a chave mestra era justamente
// o buraco encontrado na etapa 044.
const SOFT_DELETE_TABLES: readonly AllowedTable[] = ["companies", "deals"];

// Allowlist de colunas graváveis por integradores externos via API pública.
// Antes o POST fazia `{ ...body, user_id }` — o corpo inteiro era gravado,
// então um cliente da API podia injetar organization_id (escrevendo numa
// org alheia), id, ipc_score, enriched, raw_data, version, deleted_at etc.
// Só os campos de negócio legítimos abaixo passam; tudo mais é descartado
// silenciosamente (id/user_id/organization_id são sempre definidos pelo
// servidor, nunca pelo corpo da requisição).
const WRITABLE_COLUMNS: Record<AllowedTable, readonly string[]> = {
  companies: [
    "name", "sector", "location", "website", "phone", "email", "employees",
    "revenue", "cnpj", "linkedin_url", "instagram_url", "description",
    "logo_url", "starred", "lat", "lng",
  ],
  deals: [
    "title", "description", "value", "currency", "company_id",
    "stakeholder_id", "expected_close_date", "closed_at", "priority",
    "tags", "position", "stage_id",
  ],
  stakeholders: [
    "company_id", "full_name", "role", "department", "seniority", "email",
    "phone", "linkedin_url", "avatar_url", "tags", "notes", "last_contacted_at",
  ],
};

function pickWritable(table: AllowedTable, body: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const key of WRITABLE_COLUMNS[table]) {
    if (key in body) out[key] = body[key];
  }
  // Etapa 118: grava sempre os 14 digitos. Sem isso um CNPJ com pontuacao
  // entrava no banco e nunca casava com `cnpj_enrich_cache` (que exige
  // ^[0-9]{14}$), fazendo o cliente pagar a consulta de novo.
  if (table === "companies" && typeof out["cnpj"] === "string") {
    out["cnpj"] = normalizeCnpj(out["cnpj"] as string);
  }
  return out;
}

// Etapas 118 e 119: validacao no servidor. O formulario ja validava, mas a API
// publica e um caminho tao real quanto ele — e nao passa por tela nenhuma.
function validatePayload(table: AllowedTable, body: Record<string, unknown>): string[] {
  return table === "companies" ? validateCompanyPayload(body) : [];
}

/**
 * v1 = o corpo que o integrador le hoje (`Payload invalido` com `details`,
 * status 400). v2 = o formato unico (422 com `fields`). Quem nao pede versao
 * fica na v1, que sai com `Deprecation`/`Sunset`.
 */
const POLITICA_CONTRATO: PoliticaDeVersao = {
  suportadas: ["v1", "v2"],
  padrao: "v1",
  descontinuadas: {
    v1: {
      desde: "2026-12-25",
      sunset: "Wed, 01 Jul 2026 00:00:00 GMT",
      substituta: "v2",
      documentacao:
        "https://github.com/adm01-debug/Promo_Lux_V2/blob/main/docs/contrato-de-entrada.md",
    },
  },
};

/**
 * Regra de negocio (CNPJ real, e-mail, URL) vem de `validateCompanyPayload` em
 * texto corrido. Na v2 vira campo: a primeira palavra da mensagem e o nome da
 * coluna quando bate com a allowlist; se nao bater, o erro e do corpo.
 */
function campoDaRegra(table: AllowedTable, erro: string): ErroDeCampo {
  const primeira = erro.split(/[\s:]/)[0] ?? "";
  const conhecido = WRITABLE_COLUMNS[table].includes(primeira);
  return {
    field: conhecido ? primeira : "(corpo)",
    code: "valor_invalido",
    message: erro,
  };
}

function validationError(
  erros: string[],
  versao: VersaoContrato,
  fields: ErroDeCampo[],
) {
  return respostaDeValidacaoCompat({
    versao,
    politica: POLITICA_CONTRATO,
    fields,
    headers: corsHeaders,
    escopo: "public-api",
    legado: () => ({
      status: 400,
      body: { error: "Payload invalido", details: erros },
    }),
  });
}

// Client do supabase-js derivado da fabrica abaixo: sem o tipo Database gerado
// (nao existe no repo), os generics ficam implicitos e nao ha `any` escrito.
function createAdminClient() {
  return createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );
}

type SupabaseApiClient = ReturnType<typeof createAdminClient>;

type ApiKeyAuth = {
  key_id: string;
  user_id: string;
  scopes: string[];
  prefix: string | null;
  organization_id: string | null;
  rateLimit: unknown;
  assinatura?: Record<string, unknown> | null;
  entregues?: number;
};

// Payload das RPCs de um round-trip (public_api_me / public_api_events / public_api_list).
type OneRoundTripResult = {
  status?: number;
  key_id?: string | null;
  user_id?: string | null;
  prefix?: string | null;
  organization_id?: string | null;
  current_count?: number | null;
  reset_at?: string | null;
  key?: Record<string, unknown> | null;
  events?: Array<Record<string, unknown>> | null;
  next_cursor?: string | null;
  items?: Array<Record<string, unknown>> | null;
  total?: number | null;
  // G5 (REST Hook / test trigger)
  assinatura?: Record<string, unknown> | null;
  entregues?: number | null;
};

// Autentica a API key e devolve metadados + decisao de rate limit em UM
// round-trip (RPC authenticate_api_key: valida, marca last_used_at, conta a
// janela e devolve prefix/org). Enquanto a migration dessa RPC nao estiver
// aplicada na instancia, cai no caminho historico de 4 round-trips.
// Etapa 038: distingue falha de infraestrutura (503) de chave invalida (401).
class RateLimitUnavailableError extends Error {
  constructor(detail: string) {
    super(`rate limit unavailable: ${detail}`);
    this.name = "RateLimitUnavailableError";
  }
}

async function authenticateApiKey(supabase: SupabaseApiClient, keyHash: string): Promise<ApiKeyAuth | null> {
  const { data, error } = await supabase.rpc("authenticate_api_key", {
    _key_hash: keyHash,
  });

  if (!error) {
    const row = (data ?? [])[0] as {
      key_id: string;
      user_id: string;
      scopes: string[] | null;
      prefix: string | null;
      organization_id: string | null;
      allowed: boolean | null;
      current_count: number | null;
      reset_at: string | null;
    } | undefined;
    if (!row) return null;
    if (typeof row.allowed === "boolean") noteRateLimitSuccess();
    return {
      key_id: row.key_id,
      user_id: row.user_id,
      scopes: row.scopes ?? [],
      prefix: row.prefix ?? null,
      organization_id: row.organization_id ?? null,
      rateLimit: { allowed: row.allowed, current_count: row.current_count, reset_at: row.reset_at },
    };
  }

  const missingFunction = error.code === "PGRST202" || /Could not find the function/i.test(error.message ?? "");
  if (!missingFunction) {
    // Etapa 038: erro de infraestrutura nao e "chave invalida". Esta RPC faz
    // autenticacao e contagem no mesmo statement, entao sem ela nao ha como
    // saber de quem e a chave: 503 e a resposta honesta.
    throw new RateLimitUnavailableError(error.message ?? "rpc error");
  }

  const { data: keyRows, error: keyErr } = await supabase.rpc("verify_api_key", { _key_hash: keyHash });
  if (keyErr || !keyRows?.length) return null;
  const legacy = keyRows[0] as { user_id: string; scopes: string[] | null; key_id: string };
  await supabase.rpc("touch_api_key", { _key_id: legacy.key_id });
  const { data: rl, error: rlErr } = await supabase.rpc("check_api_key_rate_limit", {
    _api_key_id: legacy.key_id,
  });
  if (!rlErr) noteRateLimitSuccess();
  const { data: meta } = await supabase
    .from("api_keys")
    .select("prefix, organization_id")
    .eq("id", legacy.key_id)
    .maybeSingle();
  return {
    key_id: legacy.key_id,
    user_id: legacy.user_id,
    scopes: legacy.scopes ?? [],
    prefix: meta?.prefix ?? null,
    organization_id: meta?.organization_id ?? null,
    rateLimit: rl,
  };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });

  // A especificacao e publica de proposito: descreve rotas e formatos, nao
  // dados. Escrever o cliente a partir dela e o primeiro passo de qualquer
  // integracao, e exigi-la autenticada obrigaria a ter chave antes de saber
  // como usar a chave. Nao entra em `respond`: nao ha chave para registrar em
  // `api_request_logs`.
  {
    const segsSpec = new URL(req.url).pathname.split("/").filter(Boolean);
    const alvo = segsSpec[segsSpec.length - 1];
    if (req.method === "GET" && (alvo === "openapi.json" || alvo === "public-api.json")) {
      return new Response(JSON.stringify(PUBLIC_API_SPEC), {
        headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "public, max-age=300" },
    });
    }
  }

  const versaoContrato = resolverVersao(req, POLITICA_CONTRATO, {
    escopo: "public-api",
    headers: corsHeaders,
  });
  if (!versaoContrato.ok) return versaoContrato.resposta;
  const versao = versaoContrato.versao;

  const startedAt = Date.now();
  const url = new URL(req.url);
  const ip = getClientIp(req);
  const userAgent = req.headers.get("user-agent") ?? null;
  const logCtx: {
    api_key_id: string | null;
    api_key_prefix: string | null;
    organization_id: string | null;
    user_id: string | null;
    resource: string | null;
  } = { api_key_id: null, api_key_prefix: null, organization_id: null, user_id: null, resource: null };
  let supabaseForLog: SupabaseApiClient | null = null;
  // Reserva de Idempotency-Key ainda sem resposta gravada (etapa 165). Fica
  // aqui fora para que uma excecao inesperada tambem a libere — senao a chave
  // ficaria travada em "em andamento" para sempre.
  let liberarReservaPendente: (() => Promise<void>) | null = null;

  // Etapa 180 (G22-6): a mensagem crua do Postgres (nome de coluna, nome de
  // constraint, as vezes o proprio SQL) nao pode ir para quem chama a API. O
  // detalhe real continua disponivel: vai para `error_message` no
  // api_request_logs (via `errorMessage`) e para o log do servidor, ambos
  // amarrados pela mesma correlacao devolvida ao cliente.
  const corpoDeErroDeBanco = (
    detalhe: { message?: string } | null | undefined,
    mensagem: string,
    codigo: string,
    correlacao: string,
  ) => {
    logErro("public-api", "falha no banco", {
      code: codigo,
      correlation_id: correlacao,
      detalhe: detalhe?.message?.slice(0, 500),
    }, req);
    return corpoDeErro(codigo, mensagem, correlacao);
  };

  const respond = async (body: unknown, status = 200, errorMessage?: string, extraHeaders: Record<string, string> = {}) => {
    const res = new Response(JSON.stringify(body), {
      status,
      headers: { ...corsHeaders, "Content-Type": "application/json", ...extraHeaders },
    });
    try {
      const client = supabaseForLog ?? createAdminClient();
      const logged = client.from("api_request_logs").insert({
        api_key_id: logCtx.api_key_id,
        api_key_prefix: logCtx.api_key_prefix,
        organization_id: logCtx.organization_id,
        user_id: logCtx.user_id,
        method: req.method,
        path: url.pathname,
        resource: logCtx.resource,
        status_code: status,
        duration_ms: Date.now() - startedAt,
        ip_address: ip,
        user_agent: userAgent,
        error_message: errorMessage ?? (status >= 400 ? (typeof body === "object" && body && "error" in body ? String((body as { error: unknown }).error) : null) : null),
      })
        // O log nunca pode atrasar a resposta: sai do caminho critico.
        .then(() => {}, () => {});
      const edgeRuntime = (globalThis as {
        EdgeRuntime?: { waitUntil?: (promise: PromiseLike<unknown>) => void };
      }).EdgeRuntime;
      if (edgeRuntime?.waitUntil) edgeRuntime.waitUntil(logged);
      else await logged;
    } catch (_) {
      // Never let logging break the response
    }
    return res;
  };

  try {
    const apiKey = req.headers.get("x-api-key");
    if (!apiKey) return await respond({ error: "Missing X-API-Key header" }, 401);

    const supabase = createAdminClient();
    supabaseForLog = supabase;

    // Assinatura de webhook e disparo de teste (gap G5) cobrem a MESMA quota por
    // chave das leituras, com a MESMA RPC que elas (`authenticate_api_key`: valida
    // a chave, marca `last_used_at` e conta) e o mesmo fail-closed da etapa 038:
    // sem decisao de quota nao se serve a chamada.
    const contarChamadaDeIntegracao = async (hash: string): Promise<Response | null> => {
      const { data: rl, error } = await supabase.rpc("authenticate_api_key", {
        _key_hash: hash,
      });
      if (error) {
        return await respond(
          { error: "Rate limit service unavailable. Retry shortly." },
          503,
          "rate_limit_unavailable",
          { "Retry-After": "5" },
        );
      }
      const decisao = parseRateLimitDecision(rl);
      if (decisao.available) noteRateLimitSuccess();
      else if (!withinFailOpenTolerance()) {
        return await respond(
          { error: "Rate limit service unavailable. Retry shortly." },
          503,
          "rate_limit_unavailable",
          { "Retry-After": "5" },
        );
      }
      if (decisao.available && !decisao.allowed) {
        return await respond(
          {
            error: "Rate limit exceeded. Retry after the current window resets.",
            current_count: decisao.currentCount,
            reset_at: decisao.resetAt,
          },
          429,
          undefined,
          { "Retry-After": retryAfterSeconds(decisao.resetAt) },
        );
      }
      return null;
    };

    // Path is something like /public-api/companies/:id — strip the function prefix
    const parts = url.pathname.split("/").filter(Boolean);
    const fnIdx = parts.indexOf("public-api");
    const segs = fnIdx >= 0 ? parts.slice(fnIdx + 1) : parts;
    const [resource, id] = segs;

    // GET /me e GET /events fecham em UM round-trip: a RPC autentica e devolve o
    // dado no mesmo statement (public_api_me / public_api_events). Antes, todo
    // request pagava dois: a auth e a leitura. Medido pelo pg_net (de dentro do
    // Supabase, 24/11/2026): /events p50 287 ms e /companies p50 284 ms - o piso de
    // dois round-trips de ~140 ms - contra 356 ms de /me, que ainda abria DUAS
    // conexoes em paralelo (o Promise.all custa dois handshakes, nao um).
    // authenticate_api_key continua sendo a unica autoridade de 401/429 e de quota;
    // aqui so repassamos o status que ela devolveu.
    const keyHash = await sha256Hex(apiKey);


    // Resposta de recusa comum as RPCs de um round-trip: devolve a Response
    // quando a credencial nao passou, ou null quando o status e 200 e quem
    // chamou monta o corpo de sucesso.
    const oneRoundTripRejection = async (b: OneRoundTripResult): Promise<Response | null> => {
      if (b.status === 401) return await respond({ error: "Invalid or expired API key" }, 401);
      if (b.status === 429) {
        return await respond(
          {
            error: "Rate limit exceeded. Retry after the current window resets.",
            current_count: b.current_count ?? null,
            reset_at: b.reset_at ?? null,
          },
          429,
          undefined,
          { "Retry-After": retryAfterSeconds(b.reset_at ?? null) },
        );
      }
      if (b.status === 404) return await respond({ error: "API key not found" }, 404);
      if (b.status !== 200) return await respond({ error: "Authentication failed" }, 500);
      return null;
    };

    if (resource === "me" || resource === "events") {
      const { data: boot, error: bootErr } = await supabase.rpc(
        resource === "me" ? "public_api_me" : "public_api_events",
        resource === "me" ? { _key_hash: keyHash } : {
          _key_hash: keyHash,
          _limit: Math.min(100, parseInt(url.searchParams.get("limit") ?? "25") || 25),
          _after: url.searchParams.get("after") || null,
          _table_name: url.searchParams.get("table") || null,
          _action: url.searchParams.get("action") || null,
        },
      );
      if (bootErr) {
        const corr = novaCorrelacao();
        return await respond(
          corpoDeErroDeBanco(bootErr, "Falha ao iniciar a requisicao.", "inicio_falhou", corr),
          500, bootErr.message, { "x-correlation-id": corr },
        );
      }
      const b = (boot ?? {}) as OneRoundTripResult;
      const rejected = await oneRoundTripRejection(b);
      if (rejected) return rejected;

      // So depois da credencial validada, como antes, o metodo errado vira 405.
      if (req.method !== "GET") return await respond({ error: "Method not allowed" }, 405);

      logCtx.api_key_id = b.key_id ?? null;
      logCtx.user_id = b.user_id ?? null;
      logCtx.api_key_prefix = b.prefix ?? null;
      logCtx.organization_id = b.organization_id ?? null;
      logCtx.resource = resource;

      if (resource === "me") {
        // A ordem das chaves e montada aqui: jsonb nao preserva a ordem de insercao.
        const k = (b.key ?? {}) as Record<string, unknown>;
        return await respond({
          data: {
            id: k.id,
            name: k.name,
            prefix: k.prefix,
            scopes: k.scopes,
            active: k.active,
            expires_at: k.expires_at,
            last_used_at: k.last_used_at,
            created_at: k.created_at,
            organization_id: k.organization_id,
            user_id: b.user_id,
          },
        });
      }

      return await respond({
        data: ((b.events ?? []) as Array<Record<string, unknown>>).map((e) => ({
          id: e.id,
          action: e.action,
          table: e.table,
          record_id: e.record_id,
          payload: e.payload,
          metadata: e.metadata,
          occurred_at: e.occurred_at,
        })),
        next_cursor: b.next_cursor ?? null,
    });
    }

    // ---- Trigger de polling do Zapier (gap G5) ---------------------------------
    //
    // `GET /events` devolve a pagina INTEIRA num campo `data`, e o Zapier itera
    // por cima dela: ele cria um item por elemento do array. O caminho de um
    // round-trip devolve os eventos dentro de `data` ja mapeados pelo codigo, e
    // o caminho antigo devolve as linhas de `audit_logs` como vieram do banco.
    // Nos dois casos o Zapier entrega UM item (o array) e o usuario nao consegue
    // mapear campo nenhum.
    //
    // Aqui o corpo e' um ARRAY dos eventos do recorte pedido. Consequencia
    // aceita: o Zapier ignora esse corpo e chama `_zapier` para descobrir as
    // chaves; por isso a de-duplicacao e' por evento (`id` = chave da linha de
    // `audit_logs`), e nao pelo cursor. O `next_cursor` sai no header
    // `X-Next-Cursor` para quem quiser paginar a mao.
    //
    // Ordem crescente aqui (a paginacao do `/events` e' decrescente) porque o
    // trigger precisa ver o mais antigo primeiro: com DESC, uma pagina com mais
    // eventos que o limite entregaria o mais novo antes dos anteriores.
    if (req.method === "GET" && resource === "events" && id === "zapier") {
      const { data: boot, error: bootErr } = await supabase.rpc("public_api_eventos_zapier", {
        _key_hash: keyHash,
        _limit: Math.min(100, parseInt(url.searchParams.get("limit") ?? "25") || 25),
        _after: url.searchParams.get("after") || null,
        _table_name: url.searchParams.get("table") || null,
        _action: url.searchParams.get("action") || null,
    });
      if (bootErr) {
        const corr = novaCorrelacao();
        return await respond(
          corpoDeErroDeBanco(bootErr, "Falha ao iniciar a requisicao.", "inicio_falhou", corr),
          500, bootErr.message, { "x-correlation-id": corr },
        );
      }
      const b = (boot ?? {}) as OneRoundTripResult;
      const rejected = await oneRoundTripRejection(b);
      if (rejected) return rejected;

      logCtx.api_key_id = b.key_id ?? null;
      logCtx.user_id = b.user_id ?? null;
      logCtx.api_key_prefix = b.prefix ?? null;
      logCtx.organization_id = b.organization_id ?? null;
      logCtx.resource = "events/zapier";

      const eventos = (b.events ?? []) as Array<Record<string, unknown>>;
      return await respond(
        eventos.map((e) => ({
          id: e.id,
          action: e.action,
          table: e.table,
          record_id: e.record_id,
          payload: e.payload ?? {},
          occurred_at: e.occurred_at,
        })),
        200,
        undefined,
        b.next_cursor ? { "X-Next-Cursor": String(b.next_cursor) } : {},
      );
    }

    // ---- REST Hook: assinatura de webhook por integracao (gap G5) --------------
    //
    // Zapier, Make e n8n assinam um webhook (`subscribe`) e o desfazem
    // (`unsubscribe`) no ciclo de vida do Zap/cenario. O destino precisa ser
    // publico: aceitar loopback ou faixa privada transformaria a API publica num
    // SSRF contra a rede interna do Supabase. As RPCs fazem a checagem dentro do
    // Postgres (mesma regra do `webhook-dispatcher`), para nao existirem dois
    // criterios.
    if ((req.method === "POST" || req.method === "DELETE") && resource === "events" && id === "subscriptions") {
      const rl = await contarChamadaDeIntegracao(keyHash);
      if (rl) return rl;
      if (req.method === "DELETE") {
        const alvo = url.searchParams.get("id");
        if (!alvo) return await respond({ error: "Informe ?id= da assinatura" }, 400);
        const { data: r, error } = await supabase.rpc("public_api_evento_desassinatura", {
          _key_hash: keyHash,
          _id: alvo,
        });
        if (error) {
          const corr = novaCorrelacao();
          return await respond(
            corpoDeErroDeBanco(error, "Nao foi possivel remover a assinatura.", "gravacao_falhou", corr),
            500, error.message, { "x-correlation-id": corr },
          );
        }
        const b = (r ?? {}) as OneRoundTripResult;
        const rejected = await oneRoundTripRejection(b);
        if (rejected) return rejected;
        if (b.status === 404) return await respond({ error: "Assinatura não encontrada" }, 404);
        return await respond({ id: alvo, deleted: true });
      }

      const corpo = await req.json().catch(() => null);
      const forma = CorpoAssinaturaDeEvento.safeParse(corpo);
      if (!forma.success) {
        const fields = camposDoSchema(forma.error, corpo);
        return respostaDeValidacaoCompat({
          versao,
          politica: POLITICA_CONTRATO,
          fields,
          headers: corsHeaders,
          escopo: "public-api",
          legado: () => ({
            status: 400,
            body: {
              error: "Informe `url` http(s) pública de até 2048 caracteres",
            },
          }),
        });
      }
      const destino = forma.data.url;
      const { data: r, error } = await supabase.rpc("public_api_evento_assinatura", {
        _key_hash: keyHash,
        _url: destino,
        _table_name: forma.data.table ?? null,
        _action: forma.data.action ?? null,
    });
      if (error) {
        const corr = novaCorrelacao();
        return await respond(
          corpoDeErroDeBanco(error, "Nao foi possivel criar a assinatura.", "gravacao_falhou", corr),
          500, error.message, { "x-correlation-id": corr },
        );
      }
      const b = (r ?? {}) as OneRoundTripResult;
      const rejected = await oneRoundTripRejection(b);
      if (rejected) return rejected;
      if (b.status === 400) {
        return await respond({ error: "O endereço precisa ser público e não pode ser da rede interna" }, 400);
      }
      const assinatura = (b.assinatura ?? {}) as Record<string, unknown>;
      return await respond(assinatura, 201);
    }

    // ---- Teste do trigger: "pull the samples / send a test event" --------------
    //
    // O Zapier procura por uma rota cujo caminho termine em `_test` ou `test`
    // para enviar um item de exemplo. Chamamos o proprio webhook `test` ja
    // assinado pela organizacao, para que a entrega use exatamente o mesmo
    // formato e a mesma assinatura HMAC da entrega real.
    if (req.method === "POST" && resource === "webhooks" && id === "test") {
      const rl = await contarChamadaDeIntegracao(keyHash);
      if (rl) return rl;
      const { data: r, error } = await supabase.rpc("public_api_evento_disparar_teste", { _key_hash: keyHash });
      if (error) {
        const corr = novaCorrelacao();
        return await respond(
          corpoDeErroDeBanco(error, "Nao foi possivel disparar o teste.", "gravacao_falhou", corr),
          500, error.message, { "x-correlation-id": corr },
        );
      }
      const b = (r ?? {}) as OneRoundTripResult;
      const rejected = await oneRoundTripRejection(b);
      if (rejected) return rejected;
      if (b.status === 404) {
        return await respond({ error: "Nenhum webhook 'test' assinado para esta organização" }, 404);
      }
      return await respond({ ok: true, entregues: b.entregues ?? 0 }, 202);
    }

    // GET lista (companies/deals/stakeholders) tambem fecha em UM round-trip
    // (RPC public_api_list). Os limites usam a MESMA expressao do caminho
    // historico logo abaixo - min(Number(limit ?? 50), 200) e max(Number(offset
    // ?? 0), 0) - e este caminho so vale para inteiro valido: entrada estranha
    // (?limit=abc, ?limit=0, ?limit=-5) cai no caminho antigo, para nao trocar o
    // que o header Range do PostgREST fazia.
    if (req.method === "GET" && !id && resource && ALLOWED_TABLES.includes(resource as AllowedTable)) {
      const limit = Math.min(Number(url.searchParams.get("limit") ?? 50), 200);
      const offset = Math.max(Number(url.searchParams.get("offset") ?? 0), 0);
      if (Number.isInteger(limit) && limit >= 1 && Number.isInteger(offset)) {
        const { data: listBoot, error: listErr } = await supabase.rpc("public_api_list", {
          _key_hash: keyHash,
          _table_name: resource,
          _limit: limit,
          _offset: offset,
          _name: url.searchParams.get("name") || null,
          _sector: url.searchParams.get("sector") || null,
        });
        if (listErr) {
          const corr = novaCorrelacao();
          return await respond(
            corpoDeErroDeBanco(listErr, "Falha ao consultar os registros.", "consulta_falhou", corr),
            500, listErr.message, { "x-correlation-id": corr },
          );
        }

        const b = (listBoot ?? {}) as OneRoundTripResult;
        const rejected = await oneRoundTripRejection(b);
        if (rejected) return rejected;

        logCtx.api_key_id = b.key_id ?? null;
        logCtx.user_id = b.user_id ?? null;
        logCtx.api_key_prefix = b.prefix ?? null;
        logCtx.organization_id = b.organization_id ?? null;
        logCtx.resource = resource;

        return await respond({ data: b.items ?? [], total: b.total ?? null, limit, offset });
      }
    }

    let auth: ApiKeyAuth | null;
    try {
      auth = await authenticateApiKey(supabase, keyHash);
    } catch (e) {
      if (!(e instanceof RateLimitUnavailableError)) throw e;
      // Etapa 038: falha de infraestrutura nao e chave invalida (401). O
      // cliente precisa saber que pode tentar de novo.
      return await respond(
        { error: "Rate limit service unavailable. Retry shortly." },
        503,
        "rate_limit_unavailable",
        { "Retry-After": "5" },
      );
    }
    if (!auth) return await respond({ error: "Invalid or expired API key" }, 401);
    const { user_id, scopes, key_id } = auth;

    // Rate limit server-side por API key (janela fixa de 1h, RPC atômica)
    const rlDecision = parseRateLimitDecision(auth.rateLimit);
    if (rlDecision.available) {
      noteRateLimitSuccess();
    } else if (!withinFailOpenTolerance()) {
      // Etapa 038: sem decisao de quota e sem contagem bem-sucedida nos ultimos
      // 60 s, servir a resposta seria servir sem teto — uma integracao em laco
      // derruba o banco de todos os clientes.
      return await respond(
        { error: "Rate limit service unavailable. Retry shortly." },
        503,
        "rate_limit_unavailable",
        { "Retry-After": "5" },
      );
    }
    if (rlDecision.available && !rlDecision.allowed) {
      return await respond(
        {
          error: "Rate limit exceeded. Retry after the current window resets.",
          current_count: rlDecision.currentCount,
          reset_at: rlDecision.resetAt,
        },
        429,
        undefined,
        { "Retry-After": retryAfterSeconds(rlDecision.resetAt) },
      );
    }
    logCtx.api_key_id = key_id;
    logCtx.user_id = user_id;
    logCtx.api_key_prefix = auth.prefix;
    logCtx.organization_id = auth.organization_id;

    logCtx.resource = resource ?? null;

    // Relatorios agregados (gap F8). Mesmo gate de chave e de quota da listagem,
    // sem escrita: quem integra pede o recorte pronto em vez de baixar a base e
    // somar do lado dele. O nome entra no segundo segmento: /reports/funnel.
    if (req.method === "GET" && resource === "reports") {
      const nome = (id ?? "") as Relatorio;
      if (!RELATORIOS.includes(nome)) {
        return await respond(
          { error: `Relatorio desconhecido. Use um de: ${RELATORIOS.join(", ")}` },
          404,
        );
      }
      const orgColuna = auth.organization_id ? "organization_id" : "user_id";
      const orgValor = auth.organization_id ?? user_id;
      const resultado = await gerarRelatorio(supabase, nome, orgColuna, orgValor);
      if (resultado.erro) {
        return await respond(
          corpoDeErroDeBanco(
            { message: resultado.erro },
            "Falha ao gerar o relatorio",
            "reports_falhou",
            novaCorrelacao(),
          ),
          500,
        );
      }
      return await respond({ data: resultado.data });
    }

    if (!resource) return await respond({ error: "Resource required (me|companies|deals|stakeholders|events|reports|webhooks)" }, 400);

    if (!ALLOWED_TABLES.includes(resource as AllowedTable)) {
      return await respond({ error: "Unknown resource" }, 404);
    }
    const table = resource as AllowedTable;

    // Etapa 128: a chave de API pertence a ORGANIZACAO
    // (`api_keys.organization_id`, NOT NULL nesta base -- ver
    // `20261126120000_quota_api_publica_por_organizacao.sql:13-14`), nao a uma
    // pessoa. Filtrar por `user_id` mostrava ao integrador apenas o que o
    // administrador dono da chave cadastrou: o que os operadores da mesma conta
    // criaram simplesmente nao existia para a integracao, sem erro nenhum.
    // `user_id` fica como caminho de reserva para a chave legada sem
    // organizacao (o caminho historico de 4 round-trips le `organization_id`
    // de `api_keys` e pode devolver nulo); sem ele uma chave assim deixaria de
    // ver tudo de uma vez.
    const escopoColuna = auth.organization_id ? "organization_id" : "user_id";
    const escopoValor = auth.organization_id ?? user_id;

    const isWrite = ["POST", "PATCH", "DELETE"].includes(req.method);
    if (isWrite && !scopes.includes("write")) {
      return await respond({ error: "API key lacks 'write' scope" }, 403);
    }

    // Etapa 165: chave de idempotencia nas gravacoes. Antes, o reenvio de uma
    // requisicao (timeout do cliente, retry de integracao, duplo clique num
    // Zapier) criava um segundo registro. A tabela `idempotency_keys` ja
    // existia e ja era usada assim em `gmaps-proxy/index.ts:355-371,564-570`.
    //
    // Diferenca em relacao ao gmaps-proxy: aqui a chave e RESERVADA antes da
    // gravacao (linha com `status_code = 0`) e so depois recebe a resposta.
    // Com isso duas requisicoes simultaneas com a mesma chave nao gravam duas
    // vezes: a segunda bate na unique (user_id, key) e leva 409.
    const rotaDeGravacao = (req.method === "POST" && !id) ||
      (req.method === "PATCH" && !!id) ||
      (req.method === "DELETE" && !!id);
    const idempotencyKey = isWrite && rotaDeGravacao ? req.headers.get("idempotency-key") : null;

    const buscarReserva = async () => {
      const { data } = await supabase
        .from("idempotency_keys")
        .select("response_body, status_code, created_at")
        .eq("user_id", user_id)
        .eq("key", idempotencyKey!)
        .maybeSingle();
      return data as { response_body: unknown; status_code: number; created_at: string } | null;
    };

    // Reserva liberada = o cliente pode tentar de novo com a MESMA chave
    // (usada quando a gravacao nao aconteceu).
    const liberarReserva = async () => {
      if (!idempotencyKey) return;
      liberarReservaPendente = null;
      await supabase
        .from("idempotency_keys")
        .delete()
        .eq("user_id", user_id)
        .eq("key", idempotencyKey);
    };

    // Fecha uma gravacao: guarda a resposta na reserva (sucesso) ou libera a
    // reserva (falha), e responde.
    const respondGravacao = async (
      body: unknown,
      status = 200,
      errorMessage?: string,
      extraHeaders: Record<string, string> = {},
    ) => {
      if (idempotencyKey) {
        if (status >= 400) {
          await liberarReserva();
        } else {
          liberarReservaPendente = null;
          await supabase
            .from("idempotency_keys")
            .update({ response_body: body as Record<string, unknown>, status_code: status })
            .eq("user_id", user_id)
            .eq("key", idempotencyKey);
        }
      }
      return await respond(body, status, errorMessage, extraHeaders);
    };

    if (idempotencyKey) {
      if (idempotencyKey.length > 255) {
        return await respond({ error: "Idempotency-Key must be at most 255 characters" }, 400);
      }
      const { error: reservaErr } = await supabase
        .from("idempotency_keys")
        .insert({ user_id, key: idempotencyKey, response_body: {}, status_code: 0 });

      if (reservaErr && reservaErr.code !== "23505") {
        // Sem a reserva nao ha garantia nenhuma: gravar seria quebrar o
        // contrato que o cliente pediu ao mandar a chave.
        logErro("public-api", "idempotencia_reserva_falhou", { motivo: reservaErr instanceof Error ? reservaErr.message : String(reservaErr) });
        return await respond(
          { error: "Idempotency service unavailable. Retry shortly." },
          503,
          "idempotency_unavailable",
          { "Retry-After": "5" },
        );
      }

      if (reservaErr) {
        const guardada = await buscarReserva();
        if (!guardada) {
          return await respond({ error: "Idempotency-Key already used" }, 409);
        }
        if (guardada.status_code === 0) {
          // A primeira requisicao com esta chave ainda esta em curso — ou
          // morreu no meio. Passados 5 minutos a reserva e considerada
          // abandonada e liberada, para a chave nao travar para sempre; o
          // proximo reenvio reserva de novo e grava.
          const abandonada = Date.now() - new Date(guardada.created_at).getTime() > 5 * 60_000;
          if (abandonada) await liberarReserva();
          return await respond(
            { error: "A request with this Idempotency-Key is still in progress" },
            409,
            undefined,
            { "Retry-After": abandonada ? "0" : "2" },
          );
        }
        return await respond(guardada.response_body, guardada.status_code, undefined, {
          "x-idempotency-hit": "true",
        });
      }

      liberarReservaPendente = liberarReserva;
    }

    // GET list
    if (req.method === "GET" && !id) {
      const limit = Math.min(Number(url.searchParams.get("limit") ?? 50), 200);
      const offset = Math.max(Number(url.searchParams.get("offset") ?? 0), 0);
      const nameFilter = url.searchParams.get("name");
      const sectorFilter = url.searchParams.get("sector");

      let query = supabase
        .from(table)
        .select("*", { count: "exact" })
        .eq(escopoColuna, escopoValor);

      // O que esta na lixeira nao volta pela API, igual ao app (ADR-008).
      if (SOFT_DELETE_TABLES.includes(table)) query = query.is("deleted_at", null);

      if (nameFilter) query = query.ilike("name", `%${nameFilter}%`);
      if (sectorFilter) query = query.ilike("sector", `%${sectorFilter}%`);

      const { data, error, count } = await query
        .range(offset, offset + limit - 1)
        .order("created_at", { ascending: false });
      if (error) {
        const corr = novaCorrelacao();
        return await respond(
          corpoDeErroDeBanco(error, "Falha ao consultar os registros.", "consulta_falhou", corr),
          500, error.message, { "x-correlation-id": corr },
        );
      }
      return await respond({ data, total: count, limit, offset });
    }

    // GET single
    if (req.method === "GET" && id) {
      let single = supabase.from(table).select("*").eq(escopoColuna, escopoValor).eq("id", id);
      if (SOFT_DELETE_TABLES.includes(table)) single = single.is("deleted_at", null);
      const { data, error } = await single.maybeSingle();
      if (error) {
        const corr = novaCorrelacao();
        return await respond(
          corpoDeErroDeBanco(error, "Falha ao consultar o registro.", "consulta_falhou", corr),
          500, error.message, { "x-correlation-id": corr },
        );
      }
      if (!data) return await respond({ error: "Not found" }, 404);
      return await respond({ data });
    }

    // POST create
    if (req.method === "POST" && !id) {
      const body = await req.json().catch(() => null);
      if (!body || typeof body !== "object") return await respondGravacao({ error: "Invalid JSON body" }, 400);
      const formaPost = SCHEMA_POR_TABELA[table].safeParse(body);
      if (!formaPost.success) {
        await liberarReserva();
        const fields = camposDoSchema(formaPost.error, body);
        return validationError(
          fields.map((c) => `${c.field}: ${c.message}`),
          versao,
          fields,
        );
      }
      const errosPost = validatePayload(table, body as Record<string, unknown>);
      if (errosPost.length > 0) {
        await liberarReserva();
        return validationError(
          errosPost,
          versao,
          errosPost.map((e) => campoDaRegra(table, e)),
        );
      }
      // `organization_id` e NOT NULL nas tres tabelas e o DEFAULT
      // (`default_org_for_current_user()`) devolve NULL para a service_role,
      // que nao tem `auth.uid()`. Sem gravar a coluna aqui o INSERT da API
      // publica morria em "null value in column organization_id" -- e o
      // registro criado nunca casaria com o filtro por organizacao acima.
      // Mesmo motivo documentado em `gmaps-proxy/index.ts:238-242`.
      const insert = {
        ...pickWritable(table, body as Record<string, unknown>),
        user_id,
        ...(auth.organization_id ? { organization_id: auth.organization_id } : {}),
      };
      const { data, error } = await supabase.from(table).insert(insert).select().single();
      if (error) {
        const corr = novaCorrelacao();
        return await respondGravacao(
          corpoDeErroDeBanco(error, "Nao foi possivel criar o registro.", "gravacao_falhou", corr),
          400, error.message, { "x-correlation-id": corr },
        );
      }
      return await respondGravacao({ data }, 201);
    }

    // PATCH update
    if (req.method === "PATCH" && id) {
      const body = await req.json().catch(() => null);
      if (!body || typeof body !== "object") return await respondGravacao({ error: "Invalid JSON body" }, 400);
      const formaPatch = SCHEMA_POR_TABELA[table].safeParse(body);
      if (!formaPatch.success) {
        await liberarReserva();
        const fields = camposDoSchema(formaPatch.error, body);
        return validationError(
          fields.map((c) => `${c.field}: ${c.message}`),
          versao,
          fields,
        );
      }
      const errosPatch = validatePayload(table, body as Record<string, unknown>);
      if (errosPatch.length > 0) {
        await liberarReserva();
        return validationError(
          errosPatch,
          versao,
          errosPatch.map((e) => campoDaRegra(table, e)),
        );
      }
      const patch = pickWritable(table, body as Record<string, unknown>);
      let updateQ = supabase.from(table).update(patch).eq(escopoColuna, escopoValor).eq("id", id);
      if (SOFT_DELETE_TABLES.includes(table)) updateQ = updateQ.is("deleted_at", null);
      const { data, error } = await updateQ.select().single();
      if (error) {
        const corr = novaCorrelacao();
        return await respondGravacao(
          corpoDeErroDeBanco(error, "Nao foi possivel atualizar o registro.", "gravacao_falhou", corr),
          400, error.message, { "x-correlation-id": corr },
        );
      }
      return await respondGravacao({ data });
    }

    // DELETE
    if (req.method === "DELETE" && id) {
      // Lixeira em vez de exclusao fisica (ADR-008): o registro fica 30 dias
      // recuperavel e some da API, exatamente como `workflow-engine:944` e o
      // `withOrg` do front fazem. Sem a coluna nao ha lixeira, entao a rota e'
      // recusada em vez de apagar em definitivo.
      if (!SOFT_DELETE_TABLES.includes(table)) {
        return await respondGravacao({ error: "Resource does not support deletion" }, 405);
      }
      const { data, error } = await supabase
        .from(table)
        .update({ deleted_at: new Date().toISOString() })
        .eq(escopoColuna, escopoValor)
        .eq("id", id)
        .is("deleted_at", null)
        .select("id")
        .maybeSingle();
      if (error) {
        const corr = novaCorrelacao();
        return await respondGravacao(
          corpoDeErroDeBanco(error, "Nao foi possivel excluir o registro.", "gravacao_falhou", corr),
          400, error.message, { "x-correlation-id": corr },
        );
      }
      if (!data) return await respondGravacao({ error: "Not found" }, 404);
      return await respondGravacao({ success: true });
    }

    return await respond({ error: "Method/route not supported" }, 405);
  } catch (e) {
    if (liberarReservaPendente) {
      try { await liberarReservaPendente(); } catch (_) { /* nunca engolir o erro original */ }
    }
    // A-056: ate aqui o corpo devolvia `e.message` — texto cru do Postgres ou do
    // runtime (nome de coluna, nome de constraint, as vezes o SQL). O detalhe
    // continua no log do servidor e em `error_message` do `api_request_logs`,
    // amarrado pela mesma correlacao que vai no corpo e no cabecalho.
    const msg = e instanceof Error ? e.message : String(e);
    const corr = novaCorrelacao();
    registrarErroInterno({
      escopo: "public-api",
      req,
      correlacao: corr,
      codigo: "erro_inesperado",
      detalheInterno: e,
    });
    return await respond(
      corpoDeErro("erro_inesperado", "Falha inesperada ao processar a requisicao.", corr),
      500, msg, { "x-correlation-id": corr },
    );
  }
});
