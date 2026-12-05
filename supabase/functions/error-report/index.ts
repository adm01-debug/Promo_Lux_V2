import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { getClientIp } from "../_shared/request-ip.ts";

/**
 * error-report — coletor de erro do navegador (etapa 291).
 *
 * O plano pedia "instalar monitoramento de erro", o que implica escolher
 * fornecedor e cadastrar chave. Esta function faz o mesmo papel sem terceiro e
 * sem segredo no bundle: `src/main.tsx` manda o erro nao tratado para ca, e a
 * gravacao acontece com `service_role`, que nunca sai do servidor.
 *
 * Portao: a chave publicavel (anon) e obrigatoria. Ela nao e segredo — esta no
 * bundle por definicao —, mas `verify_jwt = true` ja recusa chamada sem JWT
 * valido e mantem fora qualquer script sem chave. Contra inundacao:
 *   1. teto por IP na janela (mesma tabela de rate limit do login, etapa 036);
 *   2. corpo truncado em 8 KB;
 *   3. `fingerprint` calculada aqui, para agrupar o mesmo erro repetido.
 */

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const MAX_BODY = 8 * 1024;
const MAX_MESSAGE = 1000;
const MAX_STACK = 4000;
const MAX_URL = 500;
const MAX_UA = 300;
const WINDOW_MINUTES = 15;
const MAX_PER_IP = 30;

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, "Content-Type": "application/json" },
  });
}

/** Agrupa o mesmo erro: origem + mensagem normalizada (sem IDs e numeros). */
async function fingerprintar(origem: string, message: string): Promise<string> {
  const normalizada = message
    .replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, "<uuid>")
    .replace(/\d+/g, "<n>")
    .slice(0, 200);
  const bytes = new TextEncoder().encode(`${origem}|${normalizada}`);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")
    .slice(0, 32);
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);

  try {
    const raw = await req.text();
    if (raw.length > MAX_BODY) return json({ error: "payload_too_large" }, 413);

    let body: Record<string, unknown> = {};
    try { body = JSON.parse(raw) as Record<string, unknown>; }
    catch { return json({ error: "invalid json" }, 400); }

    const texto = (v: unknown, max: number): string | null =>
      typeof v === "string" && v.trim() ? v.slice(0, max) : null;

    const message = texto(body.message, MAX_MESSAGE);
    if (!message) return json({ error: "message obrigatoria" }, 400);

    const origemBruta = typeof body.origem === "string" ? body.origem : "error";
    const origem = ["error", "unhandledrejection", "react", "query"].includes(origemBruta)
      ? origemBruta
      : "error";

    const callerIp = getClientIp(req) ?? "unknown";
    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    );

    // Teto por IP reaproveita a contagem atomica da etapa 037/036. `client-errors`
    // e um namespace proprio: nao consome a cota de login.
    const { data: limite } = await supabaseAdmin.rpc("check_auth_rate_limit", {
      p_identifier: `error-report|${callerIp}`,
      p_max_attempts: MAX_PER_IP,
      p_window_minutes: WINDOW_MINUTES,
    });
    const resultado = (limite ?? {}) as { locked?: boolean; alreadyLocked?: boolean };
    if (resultado.alreadyLocked) {
      return json({ error: "rate_limited" }, 429);
    }

    // Sessao e opcional: no erro fatal de carregamento ainda nao ha usuario.
    let actorId: string | null = null;
    let organizationId: string | null = null;
    const auth = req.headers.get("Authorization") ?? "";
    if (auth.startsWith("Bearer ")) {
      const { data: usuario } = await supabaseAdmin.auth.getUser(auth.slice(7));
      actorId = usuario?.user?.id ?? null;
      if (actorId) {
        const { data: vinculo } = await supabaseAdmin
          .from("organization_members")
          .select("organization_id")
          .eq("user_id", actorId)
          .limit(1)
          .maybeSingle();
        organizationId = (vinculo as { organization_id?: string } | null)?.organization_id ?? null;
      }
    }

    const { error } = await supabaseAdmin.from("client_error_reports").insert({
      message,
      stack: texto(body.stack, MAX_STACK),
      origem,
      url: texto(body.url, MAX_URL),
      user_agent: texto(req.headers.get("user-agent"), MAX_UA)
        ?? texto(body.user_agent, MAX_UA),
      organization_id: organizationId,
      actor_id: actorId,
      ip: callerIp,
      fingerprint: await fingerprintar(origem, message),
    });
    if (error) throw error;

    // 204: nada para o cliente fazer com a resposta.
    return new Response(null, { status: 204, headers: CORS });
  } catch (err) {
    return json({ error: (err as Error).message }, 500);
  }
});