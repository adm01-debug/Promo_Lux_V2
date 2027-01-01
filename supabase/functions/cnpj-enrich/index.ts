// Enriquecimento de empresa via CNPJá.
// Fluxo:
//  1. Valida JWT + CNPJ (algoritmo dos dígitos verificadores).
//  2. Consulta cache (`cnpj_enrich_cache`) — hit vivo retorna imediatamente.
//  3. Reserva slot no rate-limit atômico (`cnpj_reserve_rate_slot`).
//     Sem slot → enfileira em `cnpj_enrich_queue` e retorna 202.
//  4. Chama CNPJá (api.cnpja.com se `CNPJA_API_KEY` presente, senão open.cnpja.com).
//  5. Persiste no cache (TTL 30d success / 24h not_found).
//  6. Em 429/5xx/timeout → enfileira e retorna 202.

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";
import { corsPara } from "../_shared/cors.ts";
import { consultarCnpja } from "../_shared/cnpja-client.ts";
import { validarCorpo } from "../_shared/contrato.ts";
import { CorpoCnpjEnrich } from "./schema.ts";
import { logErro } from "../_shared/log-estruturado.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const CNPJA_API_KEY = Deno.env.get("CNPJA_API_KEY");

const TTL_SUCCESS_MS = 30 * 24 * 60 * 60 * 1000; // 30 dias
const TTL_NOT_FOUND_MS = 24 * 60 * 60 * 1000; // 24h
const LIMIT_AUTH_RPM = Number(Deno.env.get("CNPJA_LIMIT_RPM") ?? 60);
const LIMIT_OPEN_RPM = Number(Deno.env.get("CNPJA_OPEN_LIMIT_RPM") ?? 5);

function json(status: number, body: unknown, req?: Request) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...(req ? corsPara(req) : corsPara(new Request("https://local"))), "Content-Type": "application/json" },
  });
}

const onlyDigits = (v: string) => v.replace(/\D+/g, "");

function isValidCnpj(cnpj: string): boolean {
  if (cnpj.length !== 14 || /^(\d)\1+$/.test(cnpj)) return false;
  const calc = (base: string, weights: number[]) => {
    const sum = base.split("").reduce((acc, d, i) => acc + Number(d) * weights[i], 0);
    const rest = sum % 11;
    return rest < 2 ? 0 : 11 - rest;
  };
  const w1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  const w2 = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  const d1 = calc(cnpj.slice(0, 12), w1);
  const d2 = calc(cnpj.slice(0, 12) + d1, w2);
  return d1 === Number(cnpj[12]) && d2 === Number(cnpj[13]);
}

interface CnpjaAddress {
  street?: string; number?: string; details?: string; district?: string;
  city?: string; state?: string; zip?: string; country?: { name?: string };
}
interface CnpjaResponse {
  taxId?: string;
  company?: {
    name?: string; equity?: number; size?: { text?: string };
    members?: Array<{ person?: { name?: string; taxId?: string }; role?: { text?: string }; since?: string }>;
  };
  alias?: string; founded?: string; status?: { text?: string };
  address?: CnpjaAddress;
  phones?: Array<{ area?: string; number?: string }>;
  emails?: Array<{ address?: string }>;
  mainActivity?: { id?: number; text?: string };
  sideActivities?: Array<{ id?: number; text?: string }>;
}

function formatPhone(p?: { area?: string; number?: string }): string | null {
  if (!p?.number) return null;
  const area = p.area ?? ""; const num = p.number;
  if (num.length === 9) return `(${area}) ${num.slice(0, 5)}-${num.slice(5)}`;
  if (num.length === 8) return `(${area}) ${num.slice(0, 4)}-${num.slice(4)}`;
  return `(${area}) ${num}`;
}
const formatCnpj = (c: string) => c.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, "$1.$2.$3/$4-$5");
function formatCnaeCode(id?: number): string | null {
  if (!id) return null;
  const s = String(id).padStart(7, "0");
  return `${s.slice(0, 4)}-${s.slice(4, 5)}/${s.slice(5)}`;
}

function normalize(raw: CnpjaResponse, cnpjClean: string) {
  const addr = raw.address ?? {};
  const locationParts = [addr.city, addr.state].filter(Boolean);
  const fullAddress = [
    addr.street && `${addr.street}${addr.number ? `, ${addr.number}` : ""}`,
    addr.details, addr.district,
    addr.city && addr.state ? `${addr.city} - ${addr.state}` : addr.city || addr.state,
    addr.zip,
  ].filter(Boolean).join(", ");
  const members = (raw.company?.members ?? [])
    .map((m) => ({ name: m.person?.name ?? null, role: m.role?.text ?? null, since: m.since ?? null }))
    .filter((m) => m.name);
  return {
    cnpj: formatCnpj(cnpjClean),
    name: raw.company?.name ?? null, alias: raw.alias ?? null,
    founded: raw.founded ?? null, status: raw.status?.text ?? null,
    equity: raw.company?.equity ?? null, size: raw.company?.size?.text ?? null,
    sector: raw.mainActivity?.text ?? null,
    cnae_code: formatCnaeCode(raw.mainActivity?.id),
    cnae_text: raw.mainActivity?.text ?? null,
    activities: (raw.sideActivities ?? []).map((a) => a.text).filter((t): t is string => !!t),
    activities_full: (raw.sideActivities ?? [])
      .map((a) => ({ code: formatCnaeCode(a.id), text: a.text ?? null }))
      .filter((a) => a.code || a.text),
    members,
    location: locationParts.join(" - ") || null,
    address: fullAddress || null,
    zip: addr.zip ?? null,
    phone: formatPhone(raw.phones?.[0]),
    email: raw.emails?.[0]?.address ?? null,
  };
}

// ------ shared with worker ------

export async function fetchCnpjaProvider(cnpjClean: string, useAuth: boolean, timeoutMs = 15_000) {
  // E088: URL, cabeçalho, prazo e tradução de erro ficam em
  // _shared/cnpja-client.ts para a chamada sob demanda e a fila não divergirem.
  const r = await consultarCnpja(cnpjClean, {
    chave: useAuth ? CNPJA_API_KEY : null,
    prazoMs: timeoutMs,
  });
  if (!r.respondeu) throw new Error(r.erro ?? "network_error");
  return new Response(r.corpo, { status: r.status });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsPara(req) });
  const traceId = crypto.randomUUID();

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) return json(401, { error: "missing_auth", trace_id: traceId }, req);

    const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user }, error: userErr } = await supabase.auth.getUser();
    if (userErr || !user) return json(401, { error: "invalid_auth", trace_id: traceId }, req);

    const parsed = await validarCorpo(req, CorpoCnpjEnrich, {
      escopo: "cnpj-enrich",
      headers: corsPara(req),
      correlacao: traceId,
    });
    if (!parsed.ok) return parsed.resposta;

    const cnpjClean = onlyDigits(parsed.dados.cnpj);
    if (!isValidCnpj(cnpjClean)) return json(400, { error: "invalid_cnpj", trace_id: traceId }, req);

    const admin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

    // 1. Cache lookup
    const { data: cached } = await admin
      .from("cnpj_enrich_cache")
      .select("source,status,payload,expires_at")
      .eq("cnpj", cnpjClean)
      .maybeSingle();

    if (cached && new Date(cached.expires_at).getTime() > Date.now()) {
      if (cached.status === "not_found") {
        return json(404, { error: "cnpj_not_found", cached: true, trace_id: traceId }, req);
      }
      return json(200, { source: cached.source, data: cached.payload, cached: true, trace_id: traceId }, req);
    }

    // 2. Rate-limit reserve
    const useAuth = !!CNPJA_API_KEY;
    const source = useAuth ? "cnpja" : "cnpja_open";
    const limit = useAuth ? LIMIT_AUTH_RPM : LIMIT_OPEN_RPM;
    const { data: reserved, error: reserveErr } = await admin.rpc("cnpj_reserve_rate_slot", {
      _source: source, _limit_per_minute: limit,
    });
    if (reserveErr) {
      logErro("cnpj-enrich", "reserva_falhou", { trace_id: traceId, detalheInterno: reserveErr.message }, req);
    }
    if (!reserved) {
      // Enfileira e retorna 202
      const { data: job } = await admin.from("cnpj_enrich_queue")
        .insert({ cnpj: cnpjClean, requested_by: user.id, source })
        .select("id").single();
      return json(202, { queued: true, job_id: job?.id ?? null, reason: "rate_limited", trace_id: traceId }, req);
    }

    // 3. Provider call
    let res: Response;
    try {
      res = await fetchCnpjaProvider(cnpjClean, useAuth);
    } catch (err) {
      const { data: job } = await admin.from("cnpj_enrich_queue")
        .insert({ cnpj: cnpjClean, requested_by: user.id, source, last_error: (err as Error).message })
        .select("id").single();
      return json(202, { queued: true, job_id: job?.id ?? null, reason: "network_error", trace_id: traceId }, req);
    }

    if (res.status === 404) {
      await admin.from("cnpj_enrich_cache").upsert({
        cnpj: cnpjClean, source, status: "not_found", payload: null,
        expires_at: new Date(Date.now() + TTL_NOT_FOUND_MS).toISOString(),
      });
      return json(404, { error: "cnpj_not_found", trace_id: traceId }, req);
    }
    if (res.status === 429 || res.status >= 500) {
      const details = await res.text().catch(() => "");
      const { data: job } = await admin.from("cnpj_enrich_queue")
        .insert({
          cnpj: cnpjClean, requested_by: user.id, source,
          last_error: `provider_${res.status}: ${details.slice(0, 300)}`,
        })
        .select("id").single();
      return json(202, {
        queued: true, job_id: job?.id ?? null,
        reason: res.status === 429 ? "provider_rate_limited" : "provider_error",
        trace_id: traceId,
      });
    }
    if (!res.ok) {
      const details = await res.text().catch(() => "");
      logErro("cnpj-enrich", "provider_error", { trace_id: traceId, status: res.status, detalheInterno: details }, req);
      return json(res.status, { error: "provider_error", status: res.status, trace_id: traceId });
    }

    const raw = (await res.json()) as CnpjaResponse;
    const data = normalize(raw, cnpjClean);

    await admin.from("cnpj_enrich_cache").upsert({
      cnpj: cnpjClean, source, status: "success", payload: data,
      expires_at: new Date(Date.now() + TTL_SUCCESS_MS).toISOString(),
    });

    return json(200, { source, data, cached: false, trace_id: traceId }, req);
  } catch (err) {
    logErro("cnpj-enrich", "consulta_falhou", { trace_id: traceId, detalheInterno: (err as Error).message }, req);
    return json(500, { error: "internal_error", trace_id: traceId }, req);
  }
});
