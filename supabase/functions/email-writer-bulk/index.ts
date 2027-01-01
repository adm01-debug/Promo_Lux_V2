// I4 (docs/auditoria-planejado/02-gaps-enterprise.md): escrita de e-mail em
// lote. O `ai-agent` completa o e-mail de UM prospect por vez, no chat. Aqui um
// lote de destinatarios de uma campanha (ou de empresas escolhidas) recebe
// assunto e corpo escritos para ele, gravados em
// `campaign_recipients.personalized_*`; o `campaign-dispatch` passa a preferir
// esse texto no passo correspondente.
//
// POST { campaign_id?, company_ids?, recipient_ids?, template_id?, tone?, instructions?, limit?, dry_run? }
// -> { gerados: n, falhas: [{recipient_id, motivo}], itens: [{recipient_id, email, subject, body}] }

import { respostaDeErro } from "../_shared/erro-resposta.ts";
import { logErro } from "../_shared/log-estruturado.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";
import { fetchComPrazo, PRAZOS_MS } from "../_shared/fetch-timeout.ts";
import { resolverConfigLlm } from "../_shared/llm-config.ts";
import { corsPara } from "../_shared/cors.ts";
import {
  checkFunctionRateLimit,
  rateLimitResponseBody,
} from "../_shared/org-function-rate-limit.ts";
import {
  baseResolvida,
  ehTomValido,
  lerTextoPersonalizado,
  LIMITE_POR_LOTE,
  mensagemDoDestinatario,
  PROMPT_SISTEMA,
  TONS_VALIDOS,
  type DestinatarioDoLote,
} from "../_shared/email-writer.ts";
import { validarCorpo } from "../_shared/contrato.ts";
import { BodySchema } from "./schema.ts";
import { resolverOrganizacaoAtiva } from "../_shared/organizacao-ativa.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const LLM = resolverConfigLlm();

// Teto por hora: a chamada ao gateway de IA e paga e cada requisicao gera ate
// LIMITE_POR_LOTE textos, entao o limite e menor que o do chat unitario.
const LIMITE_POR_HORA = 40;
// Chamadas simultaneas ao gateway: rapido sem estourar o limite do provedor.
const CONCORRENCIA = 3;

function json(status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

interface DestinatarioBruto {
  id: string;
  email: string;
  full_name: string | null;
  company_id: string | null;
  current_step: number | null;
}

interface EmpresaBruta {
  id: string;
  name: string | null;
  sector: string | null;
  location: string | null;
  ipc_score: number | null;
}

type ClienteAdmin = ReturnType<typeof createClient>;

/**
 * Resolve a base do modelo: biblioteca (`email_templates`) ou, sem template, o
 * primeiro passo de e-mail da sequencia da campanha.
 */
async function baseDoModelo(
  admin: ClienteAdmin,
  organizationId: string,
  templateId: string | undefined,
  sequence: unknown,
): Promise<{ subject: string | null; body: string | null }> {
  if (templateId) {
    const { data } = await admin
      .from("email_templates")
      .select("subject, body")
      .eq("id", templateId)
      .eq("organization_id", organizationId)
      .is("deleted_at", null)
      .maybeSingle();
    if (data) {
      const t = data as { subject: string | null; body: string | null };
      return { subject: t.subject, body: t.body };
    }
  }
  const passos = Array.isArray(sequence) ? sequence as Array<Record<string, unknown>> : [];
  const passoEmail = passos.find((p) => {
    const tipo = typeof p?.type === "string" ? p.type : "email";
    return tipo === "email";
  });
  return {
    subject: typeof passoEmail?.subject === "string" ? passoEmail.subject : null,
    body: typeof passoEmail?.body === "string" ? passoEmail.body : null,
  };
}

/** Gera o texto de um destinatario. Devolve null quando o modelo nao respondeu JSON valido. */
async function gerarUm(
  destinatario: DestinatarioDoLote,
  base: { subject: string | null; body: string | null },
  tom: (typeof TONS_VALIDOS)[number],
  instrucoes: string | null,
): Promise<{ subject: string; body: string } | null> {
  const resolvida = baseResolvida(base, destinatario);
  const resposta = await fetchComPrazo(
    LLM.endpoint,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${LLM.chave}`,
      },
      body: JSON.stringify({
        model: LLM.modelo,
        messages: [
          { role: "system", content: PROMPT_SISTEMA },
          {
            role: "user",
            content: mensagemDoDestinatario(destinatario, resolvida, tom, instrucoes),
          },
        ],
        max_tokens: 700,
        temperature: 0.6,
      }),
    },
    { prazoMs: PRAZOS_MS.ia },
  );

  if (!resposta.ok) {
    const erro = await resposta.text();
    throw new Error(`gateway de IA ${resposta.status}: ${erro.slice(0, 160)}`);
  }

  const respostaJson = await resposta.json();
  const conteudo = respostaJson?.choices?.[0]?.message?.content;
  return lerTextoPersonalizado(conteudo);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsPara(req) });
  if (req.method !== "POST") return respostaDeErro({
    status: 405,
    codigo: "metodo_nao_permitido",
    mensagem: "metodo nao permitido",
  });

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

  const admin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

  const validado = await validarCorpo(req, BodySchema, {
    escopo: "email-writer-bulk",
    headers: corsPara(req),
  });
  if (!validado.ok) return validado.resposta;

  // E015: org ativa informada no corpo, vinculo conferido pelo helper; so
  // sem parametro cai na padrao do usuario.
  const orgAtiva = await resolverOrganizacaoAtiva(
    anonClient,
    user.id,
    validado.dados.organization_id,
  );
  if (!orgAtiva.ok) return respostaDeErro({
    status: 403,
    codigo: orgAtiva.erro === "org_nao_membro" ? "org_nao_membro" : "org_ausente",
    mensagem: orgAtiva.mensagem,
  });
  const organizationId = orgAtiva.organizationId;
  const pedido = validado.dados;
  if (!pedido.campaign_id && !pedido.company_ids?.length && !pedido.recipient_ids?.length) {
    return respostaDeErro({
    status: 400,
    codigo: "destinatarios_ausentes",
    mensagem: "Informe campaign_id, company_ids ou recipient_ids",
  });
  }

  const recusa = await checkFunctionRateLimit(admin, {
    functionName: "email-writer-bulk",
    organizationId,
    limitPerHour: LIMITE_POR_HORA,
  });
  if (recusa) {
    return new Response(JSON.stringify(rateLimitResponseBody(recusa)), {
      status: recusa.status,
      headers: { "Content-Type": "application/json", "Retry-After": recusa.retryAfter },
    });
  }

  const limite = pedido.limit ?? LIMITE_POR_LOTE;
  const tom = ehTomValido(pedido.tone) ? pedido.tone : "consultivo";

  let sequence: unknown = null;
  let destinatarios: DestinatarioBruto[];

  async function carregarSequencia(idCampanha: string | null): Promise<unknown> {
    if (!idCampanha) return null;
    const { data: campanha } = await admin
      .from("campaigns")
      .select("id, sequence")
      .eq("id", idCampanha)
      .eq("organization_id", organizationId)
      .is("deleted_at", null)
      .maybeSingle();
    return campanha ? (campanha as { sequence: unknown }).sequence : null;
  }

  if (pedido.recipient_ids?.length) {
    // Reescrita individual: a UI manda os ids escolhidos e o texto e refeito
    // mesmo para quem ja tinha personalizacao (o filtro de pendentes nao vale).
    const { data: escolhidos, error: errEscolhidos } = await admin
      .from("campaign_recipients")
      .select("id, email, full_name, company_id, current_step, campaign_id")
      .in("id", pedido.recipient_ids)
      .eq("organization_id", organizationId)
      .is("unsubscribed_at", null);
    if (errEscolhidos) logErro("email-writer-bulk", "consulta_falhou", { detalheInterno: errEscolhidos.message }, req);
    if (errEscolhidos) respostaDeErro({
      status: 500, codigo: "consulta_falhou",
      mensagem: "Não foi possível concluir a operação.",
      detalheInterno: errEscolhidos.message, escopo: "email-writer-bulk",
    });
    destinatarios = (escolhidos ?? []) as DestinatarioBruto[];
    if (destinatarios.length === 0) {
      return respostaDeErro({
    status: 404,
    codigo: "destinatario_nao_encontrado",
    mensagem: "Destinatario nao encontrado",
  });
    }
    const campanhaDoAlvo =
      pedido.campaign_id ?? (destinatarios[0] as { campaign_id?: string | null }).campaign_id ?? null;
    sequence = await carregarSequencia(campanhaDoAlvo);
  } else if (pedido.campaign_id) {
    const { data: campanha, error: errCampanha } = await admin
      .from("campaigns")
      .select("id, sequence")
      .eq("id", pedido.campaign_id)
      .eq("organization_id", organizationId)
      .is("deleted_at", null)
      .maybeSingle();
    if (errCampanha) logErro("email-writer-bulk", "consulta_falhou", { detalheInterno: errCampanha.message }, req);
    if (errCampanha) return respostaDeErro({
      status: 500, codigo: "consulta_falhou",
      mensagem: "Não foi possível concluir a operação.",
      detalheInterno: errCampanha.message, escopo: "email-writer-bulk",
    });
    if (!campanha) return respostaDeErro({
    status: 404,
    codigo: "campanha_nao_encontrada",
    mensagem: "Campanha não encontrada.",
  });
    sequence = (campanha as { sequence: unknown }).sequence;

    // Publico: quem ainda esta na sequencia, nao descadastrou, nao deu bounce e
    // ainda nao tem texto personalizado.
    const { data: fila, error: errFila } = await admin
      .from("campaign_recipients")
      .select("id, email, full_name, company_id, current_step")
      .eq("campaign_id", pedido.campaign_id)
      .eq("organization_id", organizationId)
      .is("sequence_completed_at", null)
      .is("unsubscribed_at", null)
      .is("bounced_at", null)
      .is("personalized_at", null)
      .order("created_at", { ascending: true })
      .limit(limite);
    if (errFila) respostaDeErro({
      status: 500, codigo: "consulta_falhou",
      mensagem: "Não foi possível concluir a operação.",
      detalheInterno: errFila.message, escopo: "email-writer-bulk",
    });
    destinatarios = (fila ?? []) as DestinatarioBruto[];
  } else {
    // Sem campanha: escreve para os contatos das empresas escolhidas.
    const { data: contatos, error: errContatos } = await admin
      .from("campaign_recipients")
      .select("id, email, full_name, company_id, current_step")
      .eq("organization_id", organizationId)
      .in("company_id", pedido.company_ids ?? [])
      .is("unsubscribed_at", null)
      .limit(limite);
    if (errContatos) respostaDeErro({
      status: 500, codigo: "consulta_falhou",
      mensagem: "Não foi possível concluir a operação.",
      detalheInterno: errContatos.message, escopo: "email-writer-bulk",
    });
    destinatarios = (contatos ?? []) as DestinatarioBruto[];
    if (destinatarios.length === 0) {
      return json(422, {
        error: "Nenhum contato com e-mail para as empresas escolhidas",
        detail: "Cadastre o contato em uma campanha antes de escrever o e-mail.",
      });
    }
  }

  if (destinatarios.length === 0) {
    return json(200, { gerados: 0, falhas: [], itens: [], motivo: "sem destinatarios pendentes" });
  }

  // Dados das empresas em uma consulta so.
  const idsEmpresas = [...new Set(destinatarios.map((d) => d.company_id).filter(Boolean))] as string[];
  const empresas = new Map<string, EmpresaBruta>();
  if (idsEmpresas.length > 0) {
    const { data: linhas } = await admin
      .from("companies")
      .select("id, name, sector, location, ipc_score")
      .in("id", idsEmpresas)
      .eq("organization_id", organizationId)
      .is("deleted_at", null);
    for (const e of (linhas ?? []) as EmpresaBruta[]) empresas.set(e.id, e);
  }

  const base = await baseDoModelo(admin, organizationId, pedido.template_id, sequence);

  const itens: Array<{ recipient_id: string; email: string; subject: string; body: string }> = [];
  const falhas: Array<{ recipient_id: string; email: string; motivo: string }> = [];

  const alvos: DestinatarioDoLote[] = destinatarios.map((d) => {
    const empresa = d.company_id ? empresas.get(d.company_id) : undefined;
    return {
      recipient_id: d.id,
      email: d.email,
      full_name: d.full_name,
      empresa: empresa?.name ?? null,
      segmento: empresa?.sector ?? null,
      cidade: empresa?.location ?? null,
      cargo: null,
      ipc_score: empresa?.ipc_score ?? null,
    };
  });

  // Lotes de CONCORRENCIA para nao serializar 25 chamadas de IA.
  for (let i = 0; i < alvos.length; i += CONCORRENCIA) {
    const grupo = alvos.slice(i, i + CONCORRENCIA);
    const resultados = await Promise.allSettled(
      grupo.map((d) => gerarUm(d, base, tom, pedido.instructions ?? null)),
    );
    resultados.forEach((r, k) => {
      const alvo = grupo[k];
      if (r.status === "rejected") {
        falhas.push({ recipient_id: alvo.recipient_id, email: alvo.email, motivo: String(r.reason).slice(0, 200) });
        return;
      }
      if (!r.value) {
        falhas.push({ recipient_id: alvo.recipient_id, email: alvo.email, motivo: "resposta da IA fora do formato" });
        return;
      }
      itens.push({ recipient_id: alvo.recipient_id, email: alvo.email, subject: r.value.subject, body: r.value.body });
    });
  }

  if (pedido.dry_run) {
    return json(200, { gerados: 0, falhas, itens, simulado: true });
  }

  // Grava o texto no destinatario; o passo corrente e o passo a que o texto se
  // aplica (o disparo so usa o texto no mesmo passo).
  const passoPorDestinatario = new Map(destinatarios.map((d) => [d.id, d.current_step ?? 0]));
  const agora = new Date().toISOString();
  let gravados = 0;
  for (const item of itens) {
    const { error } = await admin
      .from("campaign_recipients")
      .update({
        personalized_subject: item.subject,
        personalized_body: item.body,
        personalized_step: passoPorDestinatario.get(item.recipient_id) ?? 0,
        personalized_at: agora,
        personalized_by: user.id,
      })
      .eq("id", item.recipient_id)
      .eq("organization_id", organizationId);
    if (error) {
      falhas.push({ recipient_id: item.recipient_id, email: item.email, motivo: error.message.slice(0, 200) });
      continue;
    }
    gravados++;
  }

  return json(200, { gerados: gravados, falhas, itens });
});