// ============================================================================
// oracle-push-crm
// Substitui `oracle-push-bitrix`: grava o decisor enriquecido no funil do
// proprio LUX (stakeholders + deals) em vez de mandar para um CRM externo.
//
// Mesma porta de entrada e mesmo formato de resposta do push antigo, para o
// painel Oracle v2 funcionar sem reescrever o fluxo:
//   body: { contact_ids: string[], crm_company_id?: string, crm_owner_id?: string }
//   resp: { ok, summary: { sent, duplicates, errors, sem_dado }, results[] }
//
// Diferencas de desenho:
//   - sem rate limit externo; o limite e o tamanho do lote (50)
//   - sem lock de "pushing_bitrix": o lock e o proprio UPDATE condicional
//     de `enrichment_status` para `pushing_crm`
// ============================================================================
import { respostaDeErro } from "../_shared/erro-resposta.ts";
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";
import { corsPara } from "../_shared/cors.ts";
import { getUserOrgIds } from "../_shared/org-membership.ts";
import { updateContact } from "../_shared/safe-update.ts";
import { OracleLogger } from "../_shared/oracle-logger.ts";
import {
  type ContactParaCrm,
  type ResultadoCrm,
  criarCard,
  encontrarStakeholderDuplicado,
  garantirEmpresa,
  registrarAtividade,
} from "../_shared/crm-funil.ts";
import { validarCorpo } from "../_shared/contrato.ts";
import { EntradaPushCrm } from "./schema.ts";
import { respostaDeErro } from "../_shared/erro-resposta.ts";

function json(req: Request, corpo: unknown, status = 200): Response {
  return new Response(JSON.stringify(corpo), {
    status,
    headers: { ...corsPara(req), "Content-Type": "application/json" },
  });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsPara(req) });
  if (req.method !== "POST") return respostaDeErro({
    status: 405,
    codigo: "method_not_allowed",
    mensagem: "method_not_allowed",
    headers: corsPara(req),
    escopo: "oracle-push-crm",
  });

  const authHeader = req.headers.get("Authorization") ?? "";
  if (!authHeader) return respostaDeErro({
    status: 401,
    codigo: "unauthorized",
    mensagem: "unauthorized",
    headers: corsPara(req),
    escopo: "oracle-push-crm",
  });

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;

  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authHeader } },
  });
  const { data: auth, error: authErr } = await userClient.auth.getUser();
  if (authErr || !auth?.user) return respostaDeErro({
    status: 401,
    codigo: "unauthorized",
    mensagem: "unauthorized",
    headers: corsPara(req),
    escopo: "oracle-push-crm",
  });
  const userId = auth.user.id;

  const validado = await validarCorpo(req, EntradaPushCrm, {
    escopo: "oracle-push-crm",
    headers: corsPara(req),
  });
  if (!validado.ok) return validado.resposta;
  const corpo = validado.dados;
  const ids = corpo.contact_ids;

  const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });
  const orgIds = await getUserOrgIds(admin, userId);
  if (orgIds.length === 0) return respostaDeErro({
    status: 403,
    codigo: "org_ausente",
    mensagem: "sem_organizacao",
    headers: corsPara(req),
    escopo: "oracle-push-crm",
  });

  const { data: candidatos, error: selErr } = await admin
    .from("lusha_contacts")
    .select(
      "id, organization_id, full_name, job_title, department_pt, linkedin_url, email, phone_formatted, crm_contact_id",
    )
    .in("id", ids)
    .in("organization_id", orgIds)
    .eq("enrichment_status", "enriched");
<<<<<<< HEAD
  if (selErr) respostaDeErro({
    status: 500, codigo: "falha_leitura_contatos",
    mensagem: "Não foi possível concluir a operação.",
    detalheInterno: selErr.message, escopo: "oracle-push-crm",
=======
  if (selErr) return respostaDeErro({
    status: 500,
    codigo: "falha_leitura_contatos",
    mensagem: "Falha ao ler os contatos para enviar.",
    headers: corsPara(req),
    detalheInterno: selErr,
    escopo: "oracle-push-crm",
>>>>>>> origin/main
  });

  const contatos = (candidatos ?? []) as ContactParaCrm[];
  if (contatos.length !== ids.length) {
    return json(req, {
      error: "contatos_invalidos",
      detail: "Alguns contatos nao existem, sao de outra organizacao ou nao estao enriquecidos.",
    }, 400);
  }

  const correlationId = crypto.randomUUID();
  const logger = new OracleLogger({
    admin,
    source: "oracle-push-crm",
    correlationId,
    userId,
    organizationId: contatos[0].organization_id,
  });

  const empresaInformada = corpo.crm_company_id;
  const resultados: ResultadoCrm[] = [];
  let sent = 0, duplicates = 0, errors = 0, semDado = 0;

  for (const c of contatos) {
    // Contato sem e-mail nem telefone nao pode virar stakeholder util.
    if (!c.email && !c.phone_formatted) {
      semDado++;
      resultados.push({ contact_id: c.id, status: "error_crm", error: "sem_email_telefone" });
      continue;
    }

    const lock = await admin
      .from("lusha_contacts")
      .update({ enrichment_status: "pushing_crm" })
      .eq("id", c.id)
      .in("organization_id", orgIds)
      .eq("enrichment_status", "enriched")
      .select("id");
    if (lock.error || !lock.data || lock.data.length === 0) {
      errors++;
      resultados.push({ contact_id: c.id, status: "error_crm", error: "lock_falhou" });
      continue;
    }

    try {
      const organizacaoId = c.organization_id;
      const empresaId = await garantirEmpresa(
        admin,
        organizacaoId,
        userId,
        c,
        empresaInformada,
      );

      const duplicado = await encontrarStakeholderDuplicado(admin, organizacaoId, c);

      if (duplicado) {
        if (empresaId) {
          await admin
            .from("stakeholders")
            .update({ company_id: empresaId })
            .eq("id", duplicado.id)
            .is("company_id", null);
        }
        await updateContact(admin, logger, c.id, {
          enrichment_status: "crm_duplicate",
          crm_contact_id: duplicado.id,
        }, "push_crm_duplicado");
        duplicates++;
        resultados.push({
          contact_id: c.id,
          status: "crm_duplicate",
          crm_contact_id: duplicado.id,
          matched_by: duplicado.matched_by,
        });
        continue;
      }

      const { data: novo, error: insErr } = await admin
        .from("stakeholders")
        .insert({
          organization_id: organizacaoId,
          user_id: userId,
          company_id: empresaId,
          full_name: c.full_name,
          role: c.job_title,
          department: c.department_pt,
          email: c.email,
          phone: c.phone_formatted,
          linkedin_url: c.linkedin_url,
          source: "oracle_v2",
          tags: ["oracle_v2"],
        })
        .select("id")
        .maybeSingle();
      if (insErr || !novo) {
        throw new Error(insErr?.message ?? "falha ao criar stakeholder");
      }
      const stakeholderId = (novo as { id: string }).id;

      const cardId = await criarCard(admin, {
        organizationId: organizacaoId,
        userId,
        stakeholderId,
        companyId: empresaId,
        titulo: `${c.full_name}${c.job_title ? ` - ${c.job_title}` : ""}`,
        observacao: "Origem: dossie Oracle v2 (decisores da Lusha + enriquecimento LeadContact).",
      });

      if (cardId) {
        await registrarAtividade(admin, cardId, userId, "Contato importado do dossie Oracle v2", {
          lusha_contact_id: c.id,
          stakeholder_id: stakeholderId,
          email: c.email,
          phone: c.phone_formatted,
          linkedin_url: c.linkedin_url,
        });
      }

      const ok = await updateContact(admin, logger, c.id, {
        enrichment_status: "sent_to_crm",
        crm_contact_id: stakeholderId,
        crm_card_id: cardId,
      }, "push_crm_ok");
      if (!ok) throw new Error("falha ao gravar o resultado no contato");

      sent++;
      resultados.push({
        contact_id: c.id,
        status: "sent_to_crm",
        crm_contact_id: stakeholderId,
        crm_card_id: cardId,
      });
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      await updateContact(admin, logger, c.id, {
        enrichment_status: "error_crm",
        last_error: `push_crm: ${msg}`.slice(0, 500),
      }, "push_crm_erro");
      errors++;
      resultados.push({ contact_id: c.id, status: "error_crm", error: msg });
    }
  }

  await logger.log({
    step: "push_crm",
    status: "success",
    message: "lote enviado ao funil proprio",
    metadata: { total: contatos.length, sent, duplicates, errors, sem_dado: semDado },
  });

  return json(req, {
    ok: true,
    correlation_id: correlationId,
    summary: { sent, duplicates, errors, sem_dado: semDado },
    results: resultados,
  });
});