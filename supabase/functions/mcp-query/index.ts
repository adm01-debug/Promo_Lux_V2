/**
 * mcp-query — Gateway MCP para SUPABASE PROMO LUX V2
 * Suporta: sql, sql_b64, admin (storage/auth proxy)
 *
 * Autenticacao (etapas 026/027, achado G11-1):
 *   - humano: JWT de sessao + papel 'admin' em organization_members
 *   - automacao: isCronAuthorized (credencial de servico, tempo constante)
 *   - x-mcp-secret sobrevive como camada ADICIONAL, nunca como unica
 *
 * Antes disso o header x-mcp-secret era o unico portao: texto fixo, sem
 * expiracao e sem vinculo com usuario, que ao vazar entregava SQL livre com a
 * chave mestra do banco.
 *
 * Somente leitura: so passa comando iniciado por SELECT / WITH ... SELECT /
 * EXPLAIN, e so uma instrucao. Lista de proibicoes (a anterior barrava apenas
 * DROP/TRUNCATE/ALTER SYSTEM/RESET ALL) nao se sustenta -- comentario SQL e
 * maiusculas derrubam qualquer regex negativa.
 *
 * Deploy: supabase functions deploy mcp-query --project-ref pttzwlbidamibjssqiqb
 */
import { createClient, type SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";
import { isCronAuthorized, timingSafeEqual } from "../_shared/cron-auth.ts";
import { fetchComPrazo, PRAZOS_MS, TempoLimiteExcedidoError } from "../_shared/fetch-timeout.ts";
import { novaCorrelacao, registrarErroInterno, respostaDeErro } from "../_shared/erro-resposta.ts";
import { logErro } from "../_shared/log-estruturado.ts";
import { getClientIp } from "../_shared/request-ip.ts";
import { validarCorpo } from "../_shared/contrato.ts";
import { CorpoConsultaMcp } from "./schema.ts";

const SECRET = Deno.env.get("MCP_SECRET");

/** Nome desta função no log, para achar a linha da correlação. */
const ESCOPO = "mcp-query";

/**
 * Origem liberada no CORS. Esta funcao aceita credencial de servico (cron) e
 * sessao admin -- um `Access-Control-Allow-Origin: *` deixaria qualquer site
 * disparar requisicao em nome do usuario logado. Mesmo padrao das outras edges
 * com allowlist (ver `health/index.ts`): origens conhecidas + `MCP_ALLOWED_ORIGINS`
 * (lista separada por virgula) para acrescentar previews. Item herdado da
 * branch `claude/fix-mcp-sql-read-only-261125-2345`.
 */
const ALLOWED_ORIGINS = [
  "https://promo-lux-v2.vercel.app",
  "http://localhost:8080",
  "http://localhost:5173",
  "http://127.0.0.1:8080",
  "http://127.0.0.1:5173",
  ...(Deno.env.get("MCP_ALLOWED_ORIGINS") ?? "")
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean),
];

function corsDaRequisicao(req: Request): Record<string, string> {
  const origin = req.headers.get("Origin") ?? "";
  return {
    "Access-Control-Allow-Origin": ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0],
    "Access-Control-Allow-Headers": "authorization, apikey, x-mcp-secret, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    Vary: "Origin",
  };
}

/**
 * Rotas do modo admin. Cada item exige metodo + caminho exatos.
 * `[id]` aceita uuid ou slug; nada fora daqui passa.
 */
const ADMIN_ROUTES: { method: string; re: RegExp }[] = [
  // Storage: listar buckets e metadados de objeto (leitura do painel)
  { method: "GET", re: /^storage\/v1\/bucket$/ },
  { method: "GET", re: /^storage\/v1\/object\/info\/[A-Za-z0-9._/-]+$/ },
  { method: "GET", re: /^storage\/v1\/object\/list\/[A-Za-z0-9._/-]+$/ },
  { method: "POST", re: /^storage\/v1\/object\/list\/[A-Za-z0-9._/-]+$/ },
  // Auth: apenas leitura do proprio usuario; a familia /admin/ do GoTrue
  // (listar, criar, banir usuarios) fica de fora de proposito.
  { method: "GET", re: /^auth\/v1\/user$/ },
];

const IS_READ_ONLY = /^\s*(SELECT|WITH|EXPLAIN)\b/i;const WRITE_KEYWORD = /\b(INSERT|UPDATE|DELETE|MERGE|TRUNCATE|DROP|ALTER|CREATE|GRANT|REVOKE|COPY|VACUUM|REINDEX|CALL|LISTEN|NOTIFY|LOCK)\b/i;

function decodeB64(b64: string): string {
  const bin   = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

function json(body: unknown, status = 200, cors: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });
}

/**
 * Remove comentarios preservando strings, para que um DELETE escondido num
 * comentario de bloco seja visto -- e para que um `--` dentro de string nao
 * corte o resto da consulta.
 */
function stripComments(sql: string): string {
  let out = "";
  let i = 0;
  while (i < sql.length) {
    const c = sql[i];
    if (c === "'") {
      let j = i + 1;
      while (j < sql.length) {
        if (sql[j] === "'" && sql[j + 1] === "'") { j += 2; continue; }
        if (sql[j] === "'") { j++; break; }
        j++;
      }
      out += sql.slice(i, j);
      i = j;
    } else if (c === "-" && sql[i + 1] === "-") {
      while (i < sql.length && sql[i] !== "\n") i++;
    } else if (c === "/" && sql[i + 1] === "*") {
      const end = sql.indexOf("*/", i + 2);
      i = end < 0 ? sql.length : end + 2;
      out += " ";
    } else {
      out += c;
      i++;
    }
  }
  return out;
}

/** true quando a consulta e de leitura e tem uma unica instrucao. */
function isReadOnly(sql: string): boolean {
  const limpo = stripComments(sql).trim();
  if (!limpo) return false;
  if (!IS_READ_ONLY.test(limpo)) return false;
  // Palavra-chave dentro de string literal e dado, nao comando.
  const semStrings = limpo.replace(/'(?:[^']|'')*'/g, "''");
  if (WRITE_KEYWORD.test(semStrings)) return false;
  // ponto e virgula so pode aparecer no final. Olha o texto ORIGINAL, o que vai
  // para o banco: `stripComments` toma o `--` de `"--"` ou `$$--$$` por
  // comentario e apagaria o `;` que vem depois.
  const semFinal = sql.trim().replace(/;\s*$/, "");
  if (semFinal.includes(";")) return false;
  return true;
}

type Caller =
  | { kind: "cron" }
  | { kind: "admin"; userId: string }
  | { kind: "denied"; status: number; reason: string };

/**
 * Portao de entrada. Aceita credencial de servico (cron) OU sessao de
 * ADMIN DE PLATAFORMA (`public.user_roles`, lido por `has_role`). O
 * x-mcp-secret, quando configurado, e exigido em cima disso -- camada extra,
 * nunca a unica.
 *
 * A-001 (critico): antes bastava ser admin de QUALQUER organizacao
 * (`organization_members.eq('role','admin')`, sem filtro de org). Como a policy
 * de INSERT de `organizations` deixa qualquer pessoa criar a propria empresa e
 * o gatilho `handle_new_organization` ja a torna admin dela, qualquer conta
 * nova virava admin em 2 passos e esta rota le o banco inteiro -- dado de todos
 * os clientes, cofre de chaves e lista de usuarios. Papel de organizacao nao
 * serve de portao aqui: o que esta rota expoe e da plataforma, nao da
 * organizacao.
 */
async function authorize(req: Request, supabaseUrl: string, anonKey: string, serviceKey: string): Promise<Caller> {
  const secretHeader = req.headers.get("x-mcp-secret");
  const secretOk = !SECRET || (!!secretHeader && timingSafeEqual(secretHeader, SECRET));

  if (isCronAuthorized(req)) {
    return secretOk ? { kind: "cron" } : { kind: "denied", status: 401, reason: "mcp_secret_invalid" };
  }

  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return { kind: "denied", status: 401, reason: "missing_bearer_token" };
  }

  const authClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authHeader } },
  });
  const { data: claimsData, error: claimsErr } = await authClient.auth.getUser();
  if (claimsErr || !claimsData?.user) {
    return { kind: "denied", status: 401, reason: "invalid_jwt" };
  }

  const callerId = claimsData.user.id as string;
  const adminClient = createClient(supabaseUrl, serviceKey);
  // `has_role` tambem recusa quem esta bloqueado por IP (`ip_blocked_org`), por
  // isso a RPC em vez de ler `user_roles` direto. Erro de RPC recusa: portao que
  // falha abrindo nao e portao.
  const { data: ehAdminDePlataforma, error: papelErr } = await adminClient.rpc("has_role", {
    _user_id: callerId,
    _role: "admin",
  });

  if (papelErr || ehAdminDePlataforma !== true) {
    await recordDenial(adminClient, {
      reason: papelErr ? "platform_admin_check_failed" : "platform_admin_required",
      actorId: callerId,
      req,
    });
    return {
      kind: "denied",
      status: papelErr ? 503 : 403,
      reason: papelErr ? "platform_admin_check_failed" : "platform_admin_required",
    };
  }

  if (!secretOk) {
    return { kind: "denied", status: 401, reason: "mcp_secret_invalid" };
  }

  return { kind: "admin", userId: callerId };
}

async function recordDenial(
  admin: SupabaseClient,
  ctx: { reason: string; actorId?: string; caller?: string; req: Request },
) {
  try {
    await admin.from("audit_logs").insert({
      action: "create",
      table_name: "__mcp_query_denied",
      record_id: crypto.randomUUID(),
      actor_id: ctx.actorId ?? null,
      new_data: {
        reason: ctx.reason,
        caller: ctx.caller ?? null,
        ip: getClientIp(ctx.req),
        user_agent: ctx.req.headers.get("user-agent") ?? null,
        executed_at: new Date().toISOString(),
      },
    });
  } catch {
    // auditoria best-effort: nunca derruba o portao
  }
}

Deno.serve(async (req) => {
  const CORS = corsDaRequisicao(req);
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405, CORS);

  if (!Deno.env.get("SUPABASE_URL") || !Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || !Deno.env.get("SUPABASE_ANON_KEY")) {
    return json({ error: "server_misconfigured" }, 500, CORS);
  }

  const validado = await validarCorpo(req, CorpoConsultaMcp, { escopo: ESCOPO, headers: CORS });
  if (!validado.ok) return validado.resposta;
  const body = validado.dados;

  const url = Deno.env.get("SUPABASE_URL")!;
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;

  const caller = await authorize(req, url, anonKey, key);
  if (caller.kind === "denied") {
    return json({ error: "Unauthorized", reason: caller.reason }, caller.status, CORS);
  }

  // ── Modo admin (proxy storage/auth) ─────────────────────────────────────────
  // Etapa 028: lista explicita. O prefixo generico anterior repassava
  // GET auth/v1/admin/users (base inteira de usuarios) e qualquer escrita, com a
  // chave mestra. Nenhum codigo em src/ chama esta funcao; a lista e a minima
  // que um painel de operacao precisa, nunca a familia /admin/ do GoTrue.
  if (body.admin) {
    const { path, method = "GET", body: adminBody } = body.admin;
    const verb = method.toUpperCase();

    const permitida = ADMIN_ROUTES.find((r) => r.method === verb && r.re.test(path));
    if (!permitida) {
      return json(
        { error: "admin.path fora da lista permitida", method: verb, path },
        403,
      );
    }

    let res: Response;
    try {
      res = await fetchComPrazo(`${url}/${path}`, {
        method: verb,
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${key}`,
          "apikey": key,
        },
        body: adminBody === undefined ? undefined : JSON.stringify(adminBody),
      }, { prazoMs: PRAZOS_MS.consulta, rotulo: `admin ${path}` });
    } catch (err) {
      if (!(err instanceof TempoLimiteExcedidoError)) throw err;
      logErro(ESCOPO, "timeout", { detalheInterno: err.message }, req);
      // Etapa 180: a mensagem do tempo-limite carrega o host do destino; ela
      // vai para o log com a correlação, não para o corpo da resposta.
      return respostaDeErro({
        status: 504,
        codigo: "timeout",
        mensagem: "O serviço não respondeu dentro do prazo.",
        detalheInterno: err,
        escopo: ESCOPO,
        headers: CORS,
      });
    }
    let data: unknown;
    try { data = await res.json(); } catch { data = null; }
    return json({ status: res.status, ok: res.ok, data });
  }

  // ── Modo SQL ─────────────────────────────────────────────────────────────────
  let sql = body.sql ?? "";
  if (body.sql_b64) {
    try { sql = decodeB64(body.sql_b64); }
    catch { return json({ error: "sql_b64 inválido" }, 400, CORS); }
  }
  sql = sql.trim();
  if (!sql) return json({ error: "empty sql" }, 400, CORS);
  if (!isReadOnly(sql)) {
    const adminClient = createClient(url, key);
    await recordDenial(adminClient, { reason: "escrita_bloqueada", caller: sql.slice(0, 200), req });
    return json(
      { error: "Somente leitura: aceito apenas SELECT, WITH ... SELECT ou EXPLAIN, em uma unica instrucao" },
      400,
    );
  }

  const limit   = Number(body.limit) || 100;
  const finalSql = IS_READ_ONLY.test(sql) && !/\blimit\b/i.test(sql) ? `${sql} LIMIT ${limit}` : sql;

  // Etapa 029: run_readonly_query substitui exec_sql, que foi removida do banco.
  // O prazo abaixo corta a ESPERA desta funcao; o cancelamento do lado do banco
  // vem do `statement_timeout` de 10s que a propria run_readonly_query aplica
  // (supabase/migrations/20261202030000_run_readonly_query_endurecida.sql:64).
  let res: Response;
  try {
    res = await fetchComPrazo(`${url}/rest/v1/rpc/run_readonly_query`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${key}`,
        "apikey": key,
      },
      body: JSON.stringify({ query: finalSql, max_rows: limit }),
    }, { prazoMs: PRAZOS_MS.consulta, rotulo: "consulta SQL" });
  } catch (err) {
    if (!(err instanceof TempoLimiteExcedidoError)) throw err;
    logErro(ESCOPO, "timeout", { detalheInterno: err.message }, req);
    return respostaDeErro({
      status: 504,
      codigo: "timeout",
      mensagem: "A consulta não respondeu dentro do prazo.",
      detalheInterno: err,
      escopo: ESCOPO,
      headers: CORS,
    });
  }

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    // Etapa 180 (achado G22-6): o erro cru do Postgres saía inteiro no corpo —
    // `message`, `details` e `hint` entregam nome de tabela, de coluna e de
    // função para quem chama. Agora o detalhe vai só para o log, com a mesma
    // correlação devolvida ao cliente.
    //
    // `sql_state` continua no corpo de propósito: é a classe padrão do
    // Postgres (ex.: `42P01` = tabela inexistente), igual em qualquer
    // instalação, e não diz nada sobre ESTE esquema. Sem ela um canal de
    // consulta fica impossível de usar; com ela, o diagnóstico segue viável.
    const correlacao = novaCorrelacao();
    registrarErroInterno({
      escopo: ESCOPO,
      req,
      correlacao,
      codigo: "consulta_falhou",
      detalheInterno: data ?? { http: res.status },
    });
    const sqlState = typeof (data as { code?: unknown } | null)?.code === "string"
      ? (data as { code: string }).code
      : null;
    return new Response(
      JSON.stringify({
        error: "Falha ao executar a consulta no banco.",
        code: "consulta_falhou",
        correlation_id: correlacao,
        sql_state: sqlState,
      }),
      { status: res.status, headers: { ...CORS, "Content-Type": "application/json" } },
    );
  }

  const rows = Array.isArray(data) ? data : (Array.isArray(data?.rows) ? data.rows : [data]);
  return json({ rows, count: rows.length });
});
