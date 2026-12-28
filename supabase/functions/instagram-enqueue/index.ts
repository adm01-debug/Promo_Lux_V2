/**
 * instagram-enqueue — enfileira uma tarefa de coleta no Instagram.
 *
 * Contrato:
 *  POST { target_type: 'profile'|'posts'|'hashtag'|'comments',
 *         target_value: string,
 *         organization_id?: uuid,
 *         params?: { limit?: number, max_attempts?: number, sla_seconds?: number,
 *                    correlation_id?: string } }
 *
 *  Corpo validado por esquema (zod): campo desconhecido e descartado.
 *
 *  200 { queue_id, trace_id, deduplicated: boolean }
 *
 * Deduplicação: (organization_id, config_hash) — se já houver tarefa 'queued'/'running'
 * com o mesmo hash, devolve a existente (deduplicated=true).
 */
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsPara } from "../_shared/cors.ts";
import { validarCorpo } from "../_shared/contrato.ts";
import { CorpoEnfileirarInstagram } from "./schema.ts";
import {
  clampLimit,
  computeConfigHash,
  normalizeTarget,
  type InstagramTargetType,
} from "../_shared/instagram-config-hash.ts";
import { resolverOrganizacaoDoPedido, type ClienteDeMembros } from "../_shared/organizacao-do-pedido.ts";
import {
  ehPedidoRepetido,
  respostaEnfileiramento,
  slaDoPedido,
} from "./entrada.ts";
import { logErro } from "../_shared/log-estruturado.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;
const SUPABASE_SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

function json(status: number, body: unknown, req?: Request) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...(req ? corsPara(req) : corsPara(new Request("https://local"))), "Content-Type": "application/json" },
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsPara(req) });
  if (req.method !== "POST") return json(405, { error: "method_not_allowed" }, req);

  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) return json(401, { error: "unauthorized" }, req);

  const authed = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    global: { headers: { Authorization: authHeader } },
  });
  const { data: claims, error: claimsErr } = await authed.auth.getUser();
  if (claimsErr || !claims?.user) return json(401, { error: "unauthorized" }, req);
  const userId = claims.user.id;

  const validado = await validarCorpo(req, CorpoEnfileirarInstagram, {
    escopo: "instagram-enqueue",
    headers: corsPara(req),
  });
  if (!validado.ok) return validado.resposta;
  const body = validado.dados;

  const target_type = body.target_type;
  const target_value = body.target_value;
  const params = body.params;

  const limit = clampLimit(params.limit, 200);
  const maxAttempts = params.max_attempts ?? 4;
  const correlation_id = params.correlation_id ?? null;

  // SLA sensível ao tipo de alvo e ao volume (entrada.ts, etapa E162).
  const slaSeconds = slaDoPedido(target_type as InstagramTargetType, limit, params.sla_seconds);

  const service = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE, {
    auth: { persistSession: false },
  });

  // Organizacao ativa da tela. Sem ela, cai na primeira associacao do usuario,
  // que e o comportamento antigo (compativel com clientes ja publicados).
  // service_role ignora RLS: a checagem de vinculo mora em
  // _shared/organizacao-do-pedido.ts (etapa E162, Q04-J2).
  const membros: ClienteDeMembros = {
    async buscarMembro(uid, orgId) {
      const { data, error } = await service
        .from("organization_members")
        .select("organization_id")
        .eq("user_id", uid)
        .eq("organization_id", orgId)
        .maybeSingle();
      return { organization_id: (data?.organization_id as string) ?? null, error };
    },
    async buscarPadrao(uid) {
      const { data, error } = await service
        .from("organization_members")
        .select("organization_id")
        .eq("user_id", uid)
        .limit(1)
        .maybeSingle();
      return { organization_id: (data?.organization_id as string) ?? null, error };
    },
  };
  const orgResolvida = await resolverOrganizacaoDoPedido(membros, userId, body.organization_id);
  if (!orgResolvida.ok) {
    return json(orgResolvida.status, { error: orgResolvida.error, details: orgResolvida.details }, req);
  }
  const organization_id = orgResolvida.organization_id;
  const normalizedTarget = normalizeTarget(target_value);
  const config_hash = await computeConfigHash({
    organization_id,
    target_type: target_type as InstagramTargetType,
    target_value: normalizedTarget,
    limit,
  });

  // Deduplicacao (etapa 169): insere primeiro e trata o conflito, em vez de
  // consultar-depois-inserir. O indice unico parcial
  // `idx_ig_queue_config_hash_active (organization_id, config_hash) WHERE
  // status IN ('queued','running')` (migration 20260723105701:46-47) e quem
  // garante a unicidade — com verificar-entao-inserir, duas requisicoes
  // simultaneas passavam as duas pela leitura e enfileiravam a mesma coleta
  // paga duas vezes. Mesmo padrao de web-scrape-enqueue/index.ts:131-143.
  const { data: inserted, error: insErr } = await service
    .from("instagram_scrape_queue")
    .insert({
      organization_id,
      target_type,
      target_value: normalizedTarget,
      params: { ...params, limit },
      config_hash,
      max_attempts: maxAttempts,
      sla_seconds: slaSeconds,
      correlation_id,
      created_by: userId,
    })
    .select("id, trace_id")
    .single();

  if (insErr) {
    // 23505 = unique_violation: ja existe tarefa ativa com o mesmo
    // (organization_id, config_hash). Devolve a existente.
    if (ehPedidoRepetido(insErr.code)) {
      const { data: existing } = await service
        .from("instagram_scrape_queue")
        .select("id, trace_id")
        .eq("organization_id", organization_id)
        .eq("config_hash", config_hash)
        .in("status", ["queued", "running"])
        .maybeSingle();
      if (existing) {
        const r = respostaEnfileiramento(existing, true);
        return json(r.status, r.body, req);
      }
    }
    logErro("instagram-enqueue", "insert_falhou", { motivo: insErr instanceof Error ? insErr.message : String(insErr) });
    return json(500, { error: "insert_failed", details: insErr.message }, req);
  }

  const resposta = respostaEnfileiramento(inserted, false);
  return json(resposta.status, resposta.body, req);
});
