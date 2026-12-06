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
import { z } from "npm:zod@3.23.8";
import {
  clampLimit,
  computeConfigHash,
  normalizeTarget,
  type InstagramTargetType,
} from "../_shared/instagram-config-hash.ts";
import { logErro } from "../_shared/log-estruturado.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;
const SUPABASE_SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

// Validacao por esquema (etapa 168): a validacao manual anterior deixava
// qualquer campo do corpo passar para dentro de `params`, e o espalhamento
// `{ limit, ...params }` em seguida sobrescrevia o `limit` ja validado. O zod
// descarta chave desconhecida, entao `params` so carrega o que esta declarado
// aqui. Faixas iguais as que o codigo antigo aplicava por clamp, para nao
// recusar chamada legitima do front (`InstagramEnqueuePanel.tsx:62`, que envia
// apenas target_type, target_value, params.limit e organization_id).
const ParamsSchema = z
  .object({
    limit: z.number().int().min(1).max(1000).optional(),
    max_attempts: z.number().int().min(1).max(10).optional(),
    sla_seconds: z.number().int().min(10).max(3600).optional(),
    correlation_id: z.string().min(1).max(200).optional(),
  })
  .default({});

const BodySchema = z.object({
  target_type: z.enum(["profile", "posts", "hashtag", "comments"]),
  target_value: z.string().trim().min(1).max(500),
  organization_id: z.string().uuid().optional(),
  params: ParamsSchema,
});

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

  let body: z.infer<typeof BodySchema>;
  try {
    body = BodySchema.parse(await req.json());
  } catch (e) {
    return json(400, { error: "invalid_body", details: (e as Error).message }, req);
  }

  const target_type = body.target_type;
  const target_value = body.target_value;
  const params = body.params;

  const limit = clampLimit(params.limit, 200);
  const maxAttempts = params.max_attempts ?? 4;
  const correlation_id = params.correlation_id ?? null;

  // SLA sensível ao tipo de alvo e ao volume solicitado.
  //   profile    → 60 + 2.0s/item   (custo por post fetchado)
  //   posts      → 60 + 1.5s/item
  //   hashtag    → 60 + 1.2s/item
  //   comments   → 60 + 0.8s/item
  //   override:  params.sla_seconds (10..3600)
  const perItem: Record<InstagramTargetType, number> = {
    profile: 2.0, posts: 1.5, hashtag: 1.2, comments: 0.8,
  };
  const derivedSla = Math.max(
    30,
    Math.min(3600, Math.round(60 + perItem[target_type as InstagramTargetType] * limit)),
  );
  const slaSeconds = params.sla_seconds ?? derivedSla;

  const service = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE, {
    auth: { persistSession: false },
  });

  // Organizacao ativa da tela. Sem ela, cai na primeira associacao do usuario,
  // que e o comportamento antigo (compativel com clientes ja publicados).
  const requestedOrgId = body.organization_id ?? "";
  let organization_id: string;
  if (requestedOrgId) {
    // service_role ignora RLS: sem esta checagem um usuario autenticado em
    // qualquer org enfileiraria coleta cobrada de uma organizacao alheia.
    const { data: membership, error: memErr } = await service
      .from("organization_members")
      .select("organization_id")
      .eq("user_id", userId)
      .eq("organization_id", requestedOrgId)
      .maybeSingle();
    if (memErr) return json(500, { error: "membership_check_failed", details: memErr.message }, req);
    if (!membership) return json(403, { error: "not_a_member" }, req);
    organization_id = membership.organization_id as string;
  } else {
    const { data: membership, error: memErr } = await service
      .from("organization_members")
      .select("organization_id")
      .eq("user_id", userId)
      .limit(1)
      .maybeSingle();
    if (memErr || !membership) return json(403, { error: "no_organization" }, req);
    organization_id = membership.organization_id as string;
  }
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
    if ((insErr.code ?? "").startsWith("23")) {
      const { data: existing } = await service
        .from("instagram_scrape_queue")
        .select("id, trace_id")
        .eq("organization_id", organization_id)
        .eq("config_hash", config_hash)
        .in("status", ["queued", "running"])
        .maybeSingle();
      if (existing) {
        return json(200, { queue_id: existing.id, trace_id: existing.trace_id, deduplicated: true }, req);
      }
    }
    logErro("instagram-enqueue", "insert_falhou", { motivo: insErr instanceof Error ? insErr.message : String(insErr) });
    return json(500, { error: "insert_failed", details: insErr.message }, req);
  }

  return json(200, { queue_id: inserted.id, trace_id: inserted.trace_id, deduplicated: false }, req);
});
