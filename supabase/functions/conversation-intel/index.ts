// Conversation Intelligence — analisa textos de interações de vendas
// (emails, notas, ligações) usando LLM e extrai:
//   • sentimento (positive/neutral/negative)
//   • sinais de compra (buying_signals[])
//   • itens de ação (action_items[])
//   • próximos passos sugeridos (next_steps[])
//   • tópicos-chave (topics[])
//   • resumo executivo (summary)
//
// POST { deal_id: uuid, text?: string, text_type: "email"|"note"|"call"|"message",
//        audio_base64?: string, audio_mime?: string }
// → { analysis: ConversationAnalysis, activity_id: uuid }
//
// Com `audio_base64` (ligacao gravada) a funcao transcreve e diariza o audio,
// mede o talk ratio e analisa em uma unica chamada; `text` vira contexto
// opcional. Sem audio, o comportamento anterior e preservado, e o talk ratio
// so aparece quando o texto deixa claro quem falou.
//
// O resultado é salvo em `deal_activities` com o tipo da interação que o
// originou (note/call/email/meeting, os aceitos pelo banco) e
// `metadata.kind = "conversation_intel"`, que é como a tela identifica a análise.

import { respostaDeErro } from "../_shared/erro-resposta.ts";
import { logErro } from "../_shared/log-estruturado.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";
import { fetchComPrazo, PRAZOS_MS } from "../_shared/fetch-timeout.ts";
import { resolverConfigLlm } from "../_shared/llm-config.ts";
import { corsPara } from "../_shared/cors.ts";
import {
  extrairJsonDaResposta,
  formatarTranscricao,
  montarTextoDoUsuario,
  normalizarAnalise,
  systemPrompt,
  tipoDeAtividade,
  tituloDaAnalise,
  validarAudio,
} from "../_shared/conversation-intel-core.ts";
import { validarCorpo } from "../_shared/contrato.ts";
import { CorpoConversationIntel } from "./schema.ts";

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

  const validado = await validarCorpo(req, CorpoConversationIntel, {
    escopo: "conversation-intel",
  });
  if (!validado.ok) return validado.resposta;
  const { deal_id, text, text_type, audio_base64, audio_mime } = validado.dados;

  const temAudio = typeof audio_base64 === "string" && audio_base64.trim().length > 0;
  let audio: { format: string; bytes: number } | null = null;
  if (temAudio) {
    const v = validarAudio(audio_mime, audio_base64);
    if (!v.ok) return json(400, { error: v.erro });
    audio = { format: v.format, bytes: v.bytes };
  }

  // O negocio e da organizacao, nao de um dono unico: qualquer membro pode
  // analisar a conversa. Por isso a checagem e vinculo do usuario com a
  // organizacao DO NEGOCIO, e nao `deals.user_id = auth.uid()`.
  const { data: deal } = await adminClient
    .from("deals")
    .select("id, title, company_id, organization_id")
    .eq("id", deal_id)
    .maybeSingle();
  if (!deal) return respostaDeErro({
    status: 404,
    codigo: "deal_nao_encontrado",
    mensagem: "Deal nao encontrado",
  });

  const { data: member } = await adminClient
    .from("organization_members")
    .select("organization_id")
    .eq("user_id", user.id)
    .eq("organization_id", deal.organization_id)
    .maybeSingle();
  if (!member) return respostaDeErro({
    status: 403,
    codigo: "org_divergente",
    mensagem: "Negocio de outra organizacao",
  });

  // deals nao tem coluna company_name: o nome vem de companies via company_id.
  let companyName = "";
  if (deal.company_id) {
    const { data: company } = await adminClient
      .from("companies")
      .select("name")
      .eq("id", deal.company_id)
      .maybeSingle();
    companyName = (company as { name?: string } | null)?.name ?? "";
  }

  // Chama LLM
  let analysis: Record<string, unknown>;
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
          { role: "system", content: systemPrompt(temAudio) },
          {
            role: "user",
            content: audio
              ? [
                {
                  type: "text",
                  text: montarTextoDoUsuario({
                    textType: text_type,
                    dealTitle: deal.title,
                    companyName,
                    texto: text,
                    temAudio: true,
                  }),
                },
                {
                  type: "input_audio",
                  input_audio: { data: audio_base64!.trim(), format: audio.format },
                },
              ]
              : montarTextoDoUsuario({
                textType: text_type,
                dealTitle: deal.title,
                companyName,
                texto: text,
                temAudio: false,
              }),
          },
        ],
        max_tokens: temAudio ? 2000 : 800,
        temperature: 0.3,
      }),
    });

    if (!llmResp.ok) {
      const err = await llmResp.text();
      return json(502, { error: `LLM error: ${err.substring(0, 200)}` });
    }

    const llmData = await llmResp.json();
    const rawContent = llmData.choices?.[0]?.message?.content ?? "{}";
    // O provedor pode devolver cerca de markdown ou prosa em volta do JSON, e
    // pode omitir/renomear campos. `normalizarAnalise` garante o contrato.
    analysis = normalizarAnalise(extrairJsonDaResposta(rawContent)) as unknown as Record<string, unknown>;
  } catch (err) {
    logErro("conversation-intel", "consulta_falhou", { detalheInterno: err instanceof Error ? err.message : String(err) }, req);
    return respostaDeErro({
      status: 502, codigo: "consulta_falhou",
      mensagem: "Não foi possível concluir a operação.",
      detalheInterno: err, escopo: "conversation-intel",
    });
  }

  // Salva como deal_activity
  const normalizada = normalizarAnalise(analysis);
  const descricao = normalizada.transcript.length > 0
    ? formatarTranscricao(normalizada.transcript, 800)
    : (normalizada.summary || "Analise de conversa");

  // `type` precisa ser um dos valores aceitos pelo CHECK em producao e `title`
  // e NOT NULL; a analise se identifica por `metadata.kind`.
  const tipoAtividade = tipoDeAtividade(text_type);

  const { data: activity, error: insertErr } = await adminClient
    .from("deal_activities")
    .insert({
      deal_id,
      user_id: user.id,
      organization_id: deal.organization_id,
      type: tipoAtividade,
      title: tituloDaAnalise(tipoAtividade, temAudio),
      content: descricao,
      metadata: {
        kind: "conversation_intel",
        text_type,
        analysis: normalizada,
        analyzed_at: new Date().toISOString(),
        char_count: (text ?? "").length,
        transcript: normalizada.transcript,
        talk_ratio: normalizada.talk_ratio,
        audio: audio ? { format: audio.format, bytes: audio.bytes } : null,
      },
    })
    .select("id")
    .single();

  if (insertErr) return respostaDeErro({
    status: 500, codigo: "consulta_falhou",
    mensagem: "Não foi possível concluir a operação.",
    detalheInterno: insertErr, escopo: "conversation-intel",
  });

  return json(200, { analysis, activity_id: activity.id });
});