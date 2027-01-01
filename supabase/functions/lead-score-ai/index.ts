// Lead Scoring ML — pontua um stakeholder com Gemini 2.5 Flash
// Enriquece o scoring heurístico (SQL) com análise contextual de IA:
//   - Perfil do stakeholder (cargo, seniority, contatos)
//   - Histórico de intent signals (últimos 30 dias)
//   - Deals ativos vinculados à empresa
//   - Atividades recentes
//
// POST { stakeholder_id: uuid }
// → { score: number, tier: "hot"|"warm"|"cold", reasoning: string, signals: Record<string,number> }
//
// Atualiza lead_scores com o resultado (upsert).

import { respostaDeErro } from "../_shared/erro-resposta.ts";
import { logErro } from "../_shared/log-estruturado.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";
import { fetchComPrazo, PRAZOS_MS } from "../_shared/fetch-timeout.ts";
import { montarContextoDeLead } from "../_shared/lead-score-context.ts";
import { resolverConfigLlm } from "../_shared/llm-config.ts";
import { corsPara } from "../_shared/cors.ts";
import { validarCorpo } from "../_shared/contrato.ts";
import { CorpoLeadScore } from "./schema.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const LLM = resolverConfigLlm();

function json(status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

const SYSTEM_PROMPT = `Você é um modelo de lead scoring para vendas B2B empresariais no Brasil.
Analise o perfil completo do stakeholder e retorne um JSON com exatamente esta estrutura:

{
  "score": number entre 0 e 100,
  "tier": "hot" | "warm" | "cold",
  "reasoning": string (máx 300 chars, em português, explica o score),
  "signals": {
    "cargo_decisor"?: number,
    "intent_signals"?: number,
    "deals_ativos"?: number,
    "recencia_contato"?: number,
    "completude_perfil"?: number,
    "tecnologias_relevantes"?: number,
    "atividades_recentes"?: number
  }
}

Regras:
- hot = score >= 70 (decisor + sinais claros de interesse)
- warm = score 40-69 (gestor ou perfil parcial)
- cold = score < 40 (operacional, sem sinais, dados incompletos)
- Peso maior para: cargo C-level/diretor, sinais de intenção recentes, deals em negociação
- Retorne APENAS o JSON válido, sem markdown.`;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsPara(req) });

  const authHeader = req.headers.get("authorization");
  if (!authHeader) return respostaDeErro({
    status: 401,
    codigo: "unauthorized",
    mensagem: "Unauthorized",
  });

  const anonClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    global: { headers: { authorization: authHeader } },
  });
  const { data: { user }, error: authErr } = await anonClient.auth.getUser();
  if (authErr || !user) return respostaDeErro({
    status: 401,
    codigo: "unauthorized",
    mensagem: "Unauthorized",
  });

  const adminClient = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

  const validado = await validarCorpo(req, CorpoLeadScore, {
    escopo: "lead-score-ai",
    headers: corsPara(req),
  });
  if (!validado.ok) return validado.resposta;
  const { stakeholder_id } = validado.dados;

  // O contato pertence a organizacao: busca pelo id e confere o vinculo do
  // usuario com a organizacao DO CONTATO (quem esta em duas organizacoes nao
  // pode depender de qual vier primeiro em organization_members).
  const { data: shRow } = await adminClient
    .from("stakeholders")
    .select("*")
    .eq("id", stakeholder_id)
    .is("deleted_at", null)
    .maybeSingle();
  if (!shRow) return respostaDeErro({
    status: 404,
    codigo: "stakeholder_nao_encontrado",
    mensagem: "Stakeholder nao encontrado",
  });
  const sh = shRow as Record<string, unknown>;
  const orgId = sh.organization_id as string;

  const { data: member } = await adminClient
    .from("organization_members")
    .select("organization_id")
    .eq("user_id", user.id)
    .eq("organization_id", orgId)
    .maybeSingle();
  if (!member) return respostaDeErro({
    status: 403,
    codigo: "org_divergente",
    mensagem: "Contato de outra organizacao",
  });

  const desde30d = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();

  // Sinais de intencao: da EMPRESA do contato quando ela e conhecida (antes
  // vinham da organizacao inteira, misturando empresas que nada tem a ver com
  // este contato); sem empresa, a organizacao segue como unico recorte.
  let intentsQuery = adminClient
    .from("intent_signals")
    .select("type, signal, strength, details, created_at")
    .eq("organization_id", orgId)
    .gte("created_at", desde30d)
    .order("created_at", { ascending: false })
    .limit(10);
  if (sh.company_id) intentsQuery = intentsQuery.eq("company_id", sh.company_id as string);

  // Deals e nome da empresa do contato.
  const [intentsRes, dealsRes, companyRes] = await Promise.all([
    intentsQuery,
    sh.company_id
      ? adminClient
          .from("deals")
          .select("title, stage_id, value, updated_at")
          .eq("organization_id", orgId)
          .eq("company_id", sh.company_id as string)
          .is("deleted_at", null)
          .limit(5)
      : Promise.resolve({ data: [] as Array<Record<string, unknown>> }),
    sh.company_id
      ? adminClient.from("companies").select("name").eq("id", sh.company_id as string).maybeSingle()
      : Promise.resolve({ data: null }),
  ]);

  const intents = (intentsRes.data ?? []) as Array<Record<string, unknown>>;
  const deals = (dealsRes.data ?? []) as Array<Record<string, unknown>>;
  // stakeholders nao tem company_name: o nome vem de companies via company_id.
  const companyName = (companyRes.data as { name?: string } | null)?.name ?? "";

  // Monta contexto para o LLM
  const context = montarContextoDeLead({
    contato: sh,
    nomeDaEmpresa: companyName,
    sinais: intents,
    deals,
  });

  // Chama LLM
  let result: { score: number; tier: string; reasoning: string; signals: Record<string, number> };
  try {
    const llmResp = await fetchComPrazo(LLM.endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${LLM.chave}`,
      },
      body: JSON.stringify({
        model: LLM.modelo,
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          { role: "user", content: JSON.stringify(context, null, 2) },
        ],
        max_tokens: 600,
        temperature: 0.1,
      }),
    });

    if (!llmResp.ok) {
      const err = await llmResp.text();
      return json(502, { error: `LLM error: ${err.substring(0, 200)}` });
    }

    const llmData = await llmResp.json();
    const rawContent = llmData.choices?.[0]?.message?.content ?? "{}";
    const cleaned = rawContent.replace(/^```[a-z]*\n?/i, "").replace(/\n?```$/i, "").trim();
    result = JSON.parse(cleaned);
  } catch (err) {
    logErro("lead-score-ai", "consulta_falhou", { detalheInterno: err instanceof Error ? err.message : String(err) }, req);
    return respostaDeErro({
      status: 502, codigo: "consulta_falhou",
      mensagem: "Não foi possível concluir a operação.",
      detalheInterno: err, escopo: "lead-score-ai",
    });
  }

  // Upsert em lead_scores
  const { error: upsertErr } = await adminClient
    .from("lead_scores")
    .upsert({
      stakeholder_id,
      organization_id: orgId,
      score: Math.round(Math.max(0, Math.min(100, result.score))),
      tier: result.tier,
      signals: { ...result.signals, ai_reasoning: result.reasoning, ai_scored: true },
      computed_at: new Date().toISOString(),
    }, { onConflict: "stakeholder_id" });

  if (upsertErr) return respostaDeErro({
    status: 500, codigo: "consulta_falhou",
    mensagem: "Não foi possível concluir a operação.",
    detalheInterno: upsertErr, escopo: "lead-score-ai",
  });

  return json(200, result);
});