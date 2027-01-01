// ============================================================================
// oracle-pull-crm
// Espelha `bitrix-pull`, agora contra o funil proprio.
//
// O push (`oracle-push-crm`) grava o que veio da Lusha. Depois disso a equipe
// mexe no card DENTRO do app: muda o estagio, corrige o nome do contato. O
// pull traz essas mudancas de volta para o dossie, para o painel mostrar o
// estado de hoje e nao o estado do dia do envio.
//
// O que o pull NAO faz, de proposito (mesma regra do antigo):
//  - nao cria nem apaga contato; card apagado vira `missing`, sem tocar no banco
//  - nao sobrescreve e-mail, telefone, cargo ou departamento: esses vem da
//    Lusha e um sync apagaria o enriquecimento pago
//  - nao faz nada sem `crm_contact_id`: sem pareamento, nao ha pull
// ============================================================================
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";
import { corsPara } from "../_shared/cors.ts";
import { getUserOrgIds } from "../_shared/org-membership.ts";
import { lerCardLocal, lerStakeholderLocal } from "../_shared/crm-funil.ts";
import { validarCorpo } from "../_shared/contrato.ts";
import { EntradaPullCrm, LIMITE } from "./schema.ts";
import { respostaDeErro } from "../_shared/erro-resposta.ts";
import { logErro } from "../_shared/log-estruturado.ts";

function json(req: Request, corpo: unknown, status = 200): Response {
  return new Response(JSON.stringify(corpo), {
    status,
    headers: { ...corsPara(req), "Content-Type": "application/json" },
  });
}

interface ItemResultado {
  contact_id: string;
  status: "updated" | "unchanged" | "missing" | "not_linked" | "error";
  mudancas?: Record<string, { de: unknown; para: unknown }>;
  error?: string;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsPara(req) });
  if (req.method !== "POST") return json(req, { error: "method_not_allowed" }, 405);

  const authHeader = req.headers.get("Authorization") ?? "";
  if (!authHeader) return json(req, { error: "unauthorized" }, 401);

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;

  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authHeader } },
  });
  const { data: auth, error: authErr } = await userClient.auth.getUser();
  if (authErr || !auth?.user) return json(req, { error: "unauthorized" }, 401);
  const userId = auth.user.id;

  const validado = await validarCorpo(req, EntradaPullCrm, {
    escopo: "oracle-pull-crm",
    headers: corsPara(req),
  });
  if (!validado.ok) return validado.resposta;
  const pedidos = validado.dados.contact_ids;
  const limite = validado.dados.limite;

  const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });
  const orgIds = await getUserOrgIds(admin, userId);
  if (orgIds.length === 0) return json(req, { error: "sem_organizacao" }, 403);

  let consulta = admin
    .from("lusha_contacts")
    .select(
      "id, crm_contact_id, crm_card_id, full_name, job_title, email, phone_formatted, department_pt",
    )
    .in("organization_id", orgIds);

  if (pedidos.length > 0) {
    consulta = consulta.in("id", pedidos.slice(0, limite));
  } else {
    consulta = consulta.not("crm_contact_id", "is", null).limit(limite);
  }

  const { data: contatos, error: selErr } = await consulta;
  if (selErr) respostaDeErro({
    status: 500, codigo: "falha_leitura_contatos",
    mensagem: "Não foi possível concluir a operação.",
    detalheInterno: selErr.message, escopo: "oracle-pull-crm",
  });

  const resultados: ItemResultado[] = [];
  let updated = 0, unchanged = 0, missing = 0, notLinked = 0, errors = 0;

  for (const c of (contatos ?? []) as Array<Record<string, unknown>>) {
    const contactId = String(c.id);
    const stakeholderId = c.crm_contact_id as string | null;
    if (!stakeholderId) {
      notLinked++;
      resultados.push({ contact_id: contactId, status: "not_linked" });
      continue;
    }

    try {
      const stakeholder = await lerStakeholderLocal(admin, stakeholderId);
      if (!stakeholder) {
        missing++;
        resultados.push({ contact_id: contactId, status: "missing", error: "contato_nao_existe" });
        continue;
      }

      // O nome e o cargo sao os campos que a equipe corrige a mao no funil.
      // E-mail/telefone/org ficam intactos: sao do enriquecimento pago.
      const mudancas: Record<string, { de: unknown; para: unknown }> = {};
      const updates: Record<string, unknown> = {};

      const nomeLocal = stakeholder.full_name?.trim() ?? "";
      const nomeApp = String(c.full_name ?? "").trim();
      if (nomeLocal && nomeLocal !== nomeApp) {
        mudancas.full_name = { de: nomeApp, para: nomeLocal };
        updates.full_name = nomeLocal;
      }

      const cargoLocal = stakeholder.role?.trim() ?? "";
      const cargoApp = String(c.job_title ?? "").trim();
      if (cargoLocal && cargoLocal !== cargoApp) {
        mudancas.job_title = { de: cargoApp || null, para: cargoLocal };
        updates.job_title = cargoLocal;
      }

      // Estagio do card: guarda o nome da etapa para a UI mostrar em portugues.
      if (c.crm_card_id) {
        const card = await lerCardLocal(admin, String(c.crm_card_id));
        if (!card) {
          missing++;
          resultados.push({ contact_id: contactId, status: "missing", error: "card_nao_existe" });
          continue;
        }
        const { data: etapa } = await admin
          .from("deal_stages")
          .select("name")
          .eq("id", card.stage_id)
          .maybeSingle();
        const etapaNome = (etapa as { name?: string } | null)?.name ?? null;
        if (etapaNome) {
          mudancas.card_stage = { de: null, para: etapaNome };
          updates.card_stage = etapaNome;
        }
      }

      if (Object.keys(updates).length === 0) {
        unchanged++;
        resultados.push({ contact_id: contactId, status: "unchanged" });
        continue;
      }

      const { error: updErr } = await admin
        .from("lusha_contacts")
        .update(updates)
        .eq("id", contactId)
        .in("organization_id", orgIds);
      if (updErr) {
        errors++;
        resultados.push({ contact_id: contactId, status: "error", error: updErr.message });
        continue;
      }

      updated++;
      resultados.push({ contact_id: contactId, status: "updated", mudancas });
    } catch (e) {
      errors++;
      const detalhe = e instanceof Error ? e.message : String(e);
      logErro("oracle-pull-crm", "contato_falhou", { contact_id: contactId, detalheInterno: detalhe }, req);
      resultados.push({
        contact_id: contactId,
        status: "error",
        error: detalhe,
      });
    }
  }

  return json(req, {
    ok: true,
    summary: { updated, unchanged, missing, not_linked: notLinked, errors },
    results: resultados,
  });
});