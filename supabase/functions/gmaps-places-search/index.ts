// Melhoria #3 — Google Places API (New) via connector gateway.
// Alternativa oficial ao scraping HTML. Só executa se o feature flag
// `use_places_api_new` estiver ativo e o conector Google Maps linkado
// (variáveis LOVABLE_API_KEY + GOOGLE_MAPS_API_KEY presentes).
//
// POST body: { query: string; max_results?: number; language?: string }
// Resposta: { source: "places_api_new" | "unavailable"; places: any[]; trace_id }

import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { corsPara } from "../_shared/cors.ts";
import { z } from "https://esm.sh/zod@3.23.8";
import { fetchComPrazo, PRAZOS_MS } from "../_shared/fetch-timeout.ts";
import {
  checkFunctionRateLimit,
  rateLimitResponseBody,
} from "../_shared/org-function-rate-limit.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
const GOOGLE_MAPS_API_KEY = Deno.env.get("GOOGLE_MAPS_API_KEY");

// Etapa 232: teto por hora e por organizacao. Cada chamada e uma consulta paga
// a Places API (tier "pro", pelo FIELD_MASK abaixo). Comecar folgado e apertar
// com o consumo real.
const LIMITE_POR_HORA = 240;

const GATEWAY = "https://connector-gateway.lovable.dev/google_maps";
const FIELD_MASK = [
  "places.id",
  "places.displayName",
  "places.formattedAddress",
  "places.internationalPhoneNumber",
  "places.websiteUri",
  "places.location",
  "places.rating",
  "places.userRatingCount",
  "places.googleMapsUri",
  "places.types",
  "places.businessStatus",
].join(",");

const BodySchema = z.object({
  query: z.string().min(2).max(500),
  max_results: z.number().int().min(1).max(20).optional(),
  language: z.string().min(2).max(5).default("pt-BR"),
});

function json(status: number, body: unknown, extra: Record<string, string>, req: Request) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsPara(req), "Content-Type": "application/json", ...extra },
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsPara(req) });
  const traceId = crypto.randomUUID();

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) return json(401, { error: "missing_auth", trace_id: traceId }, {}, req);
    const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user }, error: userErr } = await supabase.auth.getUser();
    if (userErr || !user) return json(401, { error: "invalid_auth", trace_id: traceId }, {}, req);

    if (!LOVABLE_API_KEY || !GOOGLE_MAPS_API_KEY) {
      return json(200, {
        source: "unavailable",
        reason: "google_maps_connector_not_linked",
        places: [],
        trace_id: traceId,
      }, {}, req);
    }

    const admin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY ?? SUPABASE_ANON_KEY);
    const { data: flagOn, error: flagErr } = await admin.rpc("is_places_api_new_enabled");
    if (flagErr) {
      return json(500, { error: "feature_flag_unavailable", details: flagErr.message, trace_id: traceId }, {}, req);
    }
    if (!flagOn) {
      return json(200, {
        source: "unavailable",
        reason: "feature_flag_disabled",
        places: [],
        trace_id: traceId,
      }, {}, req);
    }

    const parsed = BodySchema.safeParse(await req.json());
    if (!parsed.success) {
      return json(400, { error: "invalid_body", details: parsed.error.flatten(), trace_id: traceId }, {}, req);
    }

    // A organizacao sai daqui porque e ela que paga: antes so era resolvida
    // DEPOIS da chamada, para a contabilidade (`record_places_api_call`).
    const { data: orgIdRaw } = await supabase.rpc("default_org_for_current_user");
    const orgId = typeof orgIdRaw === "string" ? orgIdRaw : null;

    const recusa = await checkFunctionRateLimit(admin, {
      functionName: "gmaps-places-search",
      organizationId: orgId,
      userId: user.id,
      limitPerHour: LIMITE_POR_HORA,
    });
    if (recusa) {
      return json(recusa.status, { ...rateLimitResponseBody(recusa), trace_id: traceId }, {
        "Retry-After": recusa.retryAfter,
      }, req);
    }

    const res = await fetchComPrazo(`${GATEWAY}/places/v1/places:searchText`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "X-Connection-Api-Key": GOOGLE_MAPS_API_KEY,
        "Content-Type": "application/json",
        "X-Goog-FieldMask": FIELD_MASK,
      },
      body: JSON.stringify({
        textQuery: parsed.data.query,
        languageCode: parsed.data.language,
        maxResultCount: parsed.data.max_results ?? 10,
      }),
    }, { prazoMs: PRAZOS_MS.buscaLugares });

    if (!res.ok) {
      const details = await res.text();
      console.error(JSON.stringify({ level: "error", trace_id: traceId, status: res.status, details }));
      return json(res.status, { error: "provider_error", status: res.status, details, trace_id: traceId }, {}, req);
    }

    const data = await res.json() as { places?: unknown[] };
    const places = data.places ?? [];

    // Registra consumo (tier "pro" pois FIELD_MASK inclui rating/phone/website).
    // Falha silenciosa: contabilidade não deve derrubar a resposta.
    try {
      if (SUPABASE_SERVICE_ROLE_KEY && places.length > 0) {
        if (orgId) {
          await admin.rpc("record_places_api_call", {
            _organization_id: orgId,
            _tier: "pro",
            _calls: places.length,
          });
        }
      }
    } catch (accErr) {
      console.warn(JSON.stringify({ level: "warn", trace_id: traceId, msg: "usage_record_failed", err: (accErr as Error).message }));
    }

    return json(200, { source: "places_api_new", places, trace_id: traceId }, {}, req);
  } catch (err) {
    console.error(JSON.stringify({ level: "error", trace_id: traceId, err: (err as Error).message }));
    return json(500, { error: "internal_error", details: (err as Error).message, trace_id: traceId }, {}, req);
  }
});
