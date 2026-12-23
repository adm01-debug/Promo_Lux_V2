import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { z } from "https://esm.sh/zod@3.23.8";
import { fetchComPrazo, PRAZOS_MS } from "../_shared/fetch-timeout.ts";
import { resolverConfigLlm } from "../_shared/llm-config.ts";
import {
  checkFunctionRateLimit,
  rateLimitResponseBody,
} from "../_shared/org-function-rate-limit.ts";
import { CABECALHOS_SDK } from "../_shared/cors.ts";

const ALLOWED_ORIGINS = [
  "https://promo-lux-v2.vercel.app",
];

function isLocalDevOrigin(origin: string): boolean {
  try {
    // origin.includes("localhost") também casa "https://evil-localhost.com"
    // ou "https://localhost.attacker.com" — só o hostname exato conta.
    const { hostname } = new URL(origin);
    return hostname === "localhost" || hostname === "127.0.0.1";
  } catch {
    return false;
  }
}

function getCorsHeaders(req: Request) {
  const origin = req.headers.get("Origin") ?? "";
  const isAllowed = ALLOWED_ORIGINS.includes(origin) || isLocalDevOrigin(origin);
  const allowedOrigin = isAllowed ? origin : ALLOWED_ORIGINS[0];
  
  return {
    "Access-Control-Allow-Origin": allowedOrigin,
    "Access-Control-Allow-Headers": `${CABECALHOS_SDK}, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version`,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
}

// ── Structured Logger ──
function createLogger(requestId: string) {
  const base = { function: "ai-agent", request_id: requestId };
  return {
    info: (msg: string, data?: Record<string, unknown>) =>
      console.log(JSON.stringify({ ...base, level: "info", msg, ...data, ts: new Date().toISOString() })),
    warn: (msg: string, data?: Record<string, unknown>) =>
      console.warn(JSON.stringify({ ...base, level: "warn", msg, ...data, ts: new Date().toISOString() })),
    error: (msg: string, data?: Record<string, unknown>) =>
      console.error(JSON.stringify({ ...base, level: "error", msg, ...data, ts: new Date().toISOString() })),
  };
}

// Etapa 232: teto por hora. O `ai-agent` nao resolve organizacao em nenhum
// ponto do fluxo (le tudo por `user_id`), entao o contador e por usuario --
// ainda poe um teto no gasto do Gateway de IA, que e o que falta. Comecar
// folgado e apertar com o consumo real, como a etapa manda.
const LIMITE_POR_HORA = 120;

const MessageSchema = z.object({
  message: z.string().min(1, "Message is required").max(2000, "Message too long"),
  /** Organização ativa da tela; sem ela o contexto cai para a org padrão do usuário. */
  organization_id: z.string().uuid().optional(),
});

/**
 * Repassa o SSE do gateway de IA e, ao final, acrescenta um evento `done`
 * com o texto completo. O front usa esse evento para persistir a resposta.
 */
function repassarStreamDaIA(corpo: ReadableStream<Uint8Array> | null): ReadableStream<Uint8Array> {
  const enc = new TextEncoder();
  const dec = new TextDecoder();
  let acumulado = "";
  let resto = "";

  if (!corpo) {
    return new ReadableStream({
      start(c) {
        c.enqueue(enc.encode(`event: done\ndata: ${JSON.stringify({ reply: "" })}\n\n`));
        c.close();
      },
    });
  }

  const leitor = corpo.getReader();

  return new ReadableStream({
    async pull(c) {
      const { done, value } = await leitor.read();
      if (done) {
        c.enqueue(enc.encode(`event: done\ndata: ${JSON.stringify({ reply: acumulado })}\n\n`));
        c.close();
        return;
      }
      // Uma linha SSE pode ser cortada entre chunks: o resto fica em `resto`.
      const linhas = (resto + dec.decode(value, { stream: true })).split("\n");
      resto = linhas.pop() ?? "";
      for (const linha of linhas) {
        if (!linha.startsWith("data:")) continue;
        const dados = linha.slice(5).trim();
        if (!dados || dados === "[DONE]") continue;
        try {
          const delta = JSON.parse(dados)?.choices?.[0]?.delta?.content;
          if (typeof delta === "string") acumulado += delta;
        } catch {
          // linha de comentario ou formato inesperado: ignora
        }
      }
      c.enqueue(value);
    },
    cancel(motivo) {
      void leitor.cancel(motivo);
    },
  });
}

serve(async (req) => {
  const requestId = crypto.randomUUID();
  const log = createLogger(requestId);
  const corsHeaders = getCorsHeaders(req);

  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  const start = performance.now();
  log.info("request_start", { method: req.method });

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
    const llm = resolverConfigLlm();
    if (!llm.chave) throw new Error("AI_API_KEY/LOVABLE_API_KEY ausente");

    // Validate JWT
    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      log.warn("auth_missing");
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
    const userId = user.id;

    const supabase = createClient(supabaseUrl, supabaseKey);

    // Validate input with Zod
    const parsed = MessageSchema.safeParse(await req.json());
    if (!parsed.success) {
      log.warn("validation_failed", { errors: parsed.error.flatten().fieldErrors });
      return new Response(JSON.stringify({ error: "Invalid input", details: parsed.error.flatten().fieldErrors }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    const { message, organization_id } = parsed.data;

    // O contexto do agente é da ORGANIZAÇÃO, não do usuário: antes as consultas
    // filtravam por `user_id` e o agente não via empresas/ICP criados por
    // colegas da mesma org, com contagem divergente do Dashboard.
    let organizationId: string | null | undefined = organization_id;
    if (organizationId) {
      // service_role ignora RLS: sem esta checagem um usuário de outra org
      // leria o contexto de uma organização alheia.
      const { data: membership } = await supabase
        .from("organization_members")
        .select("organization_id")
        .eq("user_id", userId)
        .eq("organization_id", organizationId)
        .maybeSingle();
      if (!membership) {
        return new Response(JSON.stringify({ error: "not_a_member" }), {
          status: 403,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }
    } else {
      const { data: org } = await supabase.rpc("default_org_for_current_user").single();
      const { data: memberRow } = await supabase
        .from("organization_members")
        .select("organization_id")
        .eq("user_id", userId)
        .order("created_at", { ascending: true })
        .limit(1)
        .maybeSingle();
      organizationId =
        (org as string | null) ?? (memberRow as { organization_id: string } | null)?.organization_id;
    }
    if (!organizationId) {
      return new Response(JSON.stringify({ error: "no_organization" }), {
        status: 403,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const recusa = await checkFunctionRateLimit(supabase, {
      functionName: "ai-agent",
      userId,
      limitPerHour: LIMITE_POR_HORA,
    });
    if (recusa) {
      log.warn("rate_limited", { user_id: userId, used: recusa.currentCount, limit: recusa.limit });
      return new Response(JSON.stringify(rateLimitResponseBody(recusa)), {
        status: recusa.status,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json",
          "Retry-After": recusa.retryAfter,
        },
      });
    }

    // Gather context from database.
    // NOTA: a distribuição por setor é obtida via RPC agregada (get_sector_summary),
    // evitando um full-scan de todas as empresas a cada requisição de chat.
    const [
      { count: totalCompanies },
      { count: enrichedCompanies },
      { data: topCompanies },
      { data: recentCompanies },
      { count: totalWorkflows },
      { count: totalJobs },
      { data: ipcConfig },
      { data: sectorCounts },
    ] = await Promise.all([
      supabase.from("companies").select("*", { count: "exact", head: true }).eq("organization_id", organizationId).is("deleted_at", null),
      supabase.from("companies").select("*", { count: "exact", head: true }).eq("enriched", true).eq("organization_id", organizationId).is("deleted_at", null),
      supabase.from("companies").select("name, sector, location, ipc_score, email, phone, website, enriched").eq("organization_id", organizationId).is("deleted_at", null).order("ipc_score", { ascending: false }).limit(10),
      supabase.from("companies").select("name, sector, location, ipc_score, source, created_at").eq("organization_id", organizationId).is("deleted_at", null).order("created_at", { ascending: false }).limit(5),
      supabase.from("workflows").select("*", { count: "exact", head: true }).eq("organization_id", organizationId),
      supabase.from("scrape_jobs").select("*", { count: "exact", head: true }).eq("organization_id", organizationId),
      supabase.from("ipc_config").select("criteria").eq("is_active", true).eq("organization_id", organizationId).limit(1).maybeSingle(),
      supabase.rpc("get_sector_summary", { p_org_id: organizationId }),
    ]);


    
    const sectorSummary = (sectorCounts ?? [])
      .slice(0, 8)
      .map((s: { sector: string; count: number }) => `${s.sector || "Outros"}: ${s.count}`)
      .join(", ");

    const systemPrompt = `Você é o Agente IA do LUX IA, um sistema de automação de prospecção B2B.
Responda SEMPRE em Português do Brasil. Seja conciso, use emojis moderadamente e formate com markdown.

DADOS ATUAIS DO SISTEMA:
- Total de empresas: ${totalCompanies ?? 0}
- Empresas enriquecidas: ${enrichedCompanies ?? 0}
- Workflows criados: ${totalWorkflows ?? 0}
- Jobs de raspagem: ${totalJobs ?? 0}
- Setores: ${sectorSummary || "nenhum dado"}
- Critérios IPC ativos: ${ipcConfig?.criteria ? JSON.stringify(ipcConfig.criteria) : "padrão"}

TOP 10 EMPRESAS POR SCORE IPC:
${(topCompanies ?? []).map((c: Record<string, unknown>, i: number) => `${i + 1}. ${c.name} — Score ${c.ipc_score} — ${c.sector ?? "?"} — ${c.location ?? "?"} — ${c.enriched ? "✅ Enriquecida" : "⬜ Não enriquecida"}`).join("\n")}

ÚLTIMAS EMPRESAS ADICIONADAS:
${(recentCompanies ?? []).map((c: Record<string, unknown>) => `- ${c.name} (${c.source}) — Score ${c.ipc_score}`).join("\n")}

Você pode:
1. Responder perguntas sobre as empresas do banco
2. Sugerir ações (criar workflow, iniciar raspagem, enriquecer dados)
3. Analisar tendências e padrões nos dados
4. Recomendar empresas com base no IPC

Se o usuário pedir algo que requer ação (criar workflow, raspar, etc.), descreva os passos e sugira usar a interface correspondente.`;

    // Chama o provedor de LLM configurado (AI_BASE_URL / AI_MODEL).
    const aiResponse = await fetchComPrazo(llm.endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${llm.chave}`,
      },
      body: JSON.stringify({
        model: llm.modelo,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: message },
        ],
        max_tokens: 1500,
        temperature: 0.7,
        stream: true,
      }),
    }, { prazoMs: PRAZOS_MS.ia });

    if (!aiResponse.ok) {
      const errBody = await aiResponse.text();
      log.error("ai_api_error", { status: aiResponse.status, body: errBody.slice(0, 500) });
      throw new Error(`AI API error: ${aiResponse.status}`);
    }

    const stream = repassarStreamDaIA(aiResponse.body);
    const duration = Math.round(performance.now() - start);
    log.info("request_stream_start", { duration_ms: duration, user_id: userId });

    return new Response(stream, {
      headers: {
        ...corsHeaders,
        "Content-Type": "text/event-stream; charset=utf-8",
        "Cache-Control": "no-cache, no-transform",
        "X-Accel-Buffering": "no",
      },
    });
  } catch (err) {
    const duration = Math.round(performance.now() - start);
    log.error("request_failed", { error: (err as Error).message, duration_ms: duration });
    return new Response(JSON.stringify({ error: (err as Error).message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
