// ============================================================================
// _shared/crm-funil.ts
// Substitui a cauda do Bitrix24 (CRM externo) pelo funil que ja vive no LUX.
//
// Antes: `oracle-push-bitrix` cadastrava contato e card num SPA do Bitrix
// (entityTypeId 1328, categoryId 284) e o app precisava guardar dois ids
// externos para achar o registro de volta.
//
// Agora o destino e o proprio banco:
//   - `companies`    -> empresa do decisor (casada pelo dominio do e-mail)
//   - `stakeholders` -> o decisor
//   - `deals`        -> o "card" da esteira, na primeira etapa aberta
//   - `deal_activities` -> trilha do que aconteceu
//
// Anti-duplicata usa as mesmas chaves que o push externo usava: e-mail,
// telefone e LinkedIn. O id local volta em `crm_*_id` para o pull/conferencia.
// Funcoes puras (dominio, telefone, chave do LinkedIn) ficam exportadas para
// teste sem banco.
// ============================================================================
import type { SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";

export type CrmStatus = "sent_to_crm" | "crm_duplicate" | "error_crm";

export interface ContactParaCrm {
  id: string;
  organization_id: string;
  full_name: string;
  job_title: string | null;
  department_pt: string | null;
  linkedin_url: string | null;
  email: string | null;
  phone_formatted: string | null;
  crm_contact_id: string | null;
}

export interface ResultadoCrm {
  contact_id: string;
  status: CrmStatus;
  crm_contact_id?: string | null;
  crm_card_id?: string | null;
  matched_by?: string;
  error?: string;
}

const PROVEDORES_GRATUITOS =
  /^(gmail|hotmail|outlook|yahoo|live|icloud|bol|uol|terra|protonmail|aol|msn|ig|globomail|zipmail)\./;

/** Dominio de um e-mail, ignorando provedor gratuito (nao identifica empresa). */
export function dominioDoEmail(email: string | null): string | null {
  const bruto = (email ?? "").trim().toLowerCase();
  const at = bruto.lastIndexOf("@");
  if (at <= 0) return null;
  const host = bruto.slice(at + 1).replace(/^www\./, "");
  if (!host.includes(".")) return null;
  return PROVEDORES_GRATUITOS.test(host) ? null : host;
}

/** So os digitos do telefone: e o que sobrevive a formatacao. */
export function digitosTelefone(telefone: string | null): string | null {
  const d = (telefone ?? "").replace(/\D/g, "");
  return d.length >= 8 ? d : null;
}

/** LinkedIn sem protocolo, query, barra final nem maiusculas. */
export function chaveLinkedin(url: string | null): string | null {
  const t = (url ?? "").trim().toLowerCase();
  if (!t) return null;
  const m = t.match(/linkedin\.com\/(in|company)\/([^/?#]+)/);
  return m ? `${m[1]}/${m[2]}` : null;
}

/** Nome legivel a partir do dominio (`acme-corp.com.br` -> `Acme Corp`). */
export function nomeDoDominio(dominio: string): string {
  const base = dominio.split(".")[0] ?? dominio;
  return base
    .replace(/[-_]+/g, " ")
    .replace(/\b\w/g, (m) => m.toUpperCase())
    .trim();
}

/**
 * Acha o contato ja existente na organizacao. A ordem e a do push externo
 * (e-mail, telefone, LinkedIn): e-mail muda menos que telefone, e LinkedIn
 * muda menos que e-mail.
 */
export async function encontrarStakeholderDuplicado(
  admin: SupabaseClient,
  organizationId: string,
  c: Pick<ContactParaCrm, "email" | "phone_formatted" | "linkedin_url">,
): Promise<{ id: string; matched_by: string } | null> {
  const email = (c.email ?? "").trim();
  if (email) {
    const { data } = await admin
      .from("stakeholders")
      .select("id")
      .eq("organization_id", organizationId)
      .ilike("email", email)
      .limit(1)
      .maybeSingle();
    if (data) return { id: (data as { id: string }).id, matched_by: "email" };
  }

  const tel = digitosTelefone(c.phone_formatted);
  if (tel) {
    const { data } = await admin
      .from("stakeholders")
      .select("id, phone")
      .eq("organization_id", organizationId)
      .not("phone", "is", null)
      .limit(500);
    const achado = (data ?? []).find((r) =>
      digitosTelefone((r as { phone: string | null }).phone) === tel
    );
    if (achado) return { id: (achado as { id: string }).id, matched_by: "phone" };
  }

  const li = chaveLinkedin(c.linkedin_url);
  if (li) {
    const { data } = await admin
      .from("stakeholders")
      .select("id, linkedin_url")
      .eq("organization_id", organizationId)
      .not("linkedin_url", "is", null)
      .ilike("linkedin_url", `%${li.split("/")[1]}%`)
      .limit(20);
    const achado = (data ?? []).find((r) =>
      chaveLinkedin((r as { linkedin_url: string | null }).linkedin_url) === li
    );
    if (achado) return { id: (achado as { id: string }).id, matched_by: "linkedin" };
  }

  return null;
}

/** Acha ou cria a empresa do decisor pelo dominio do e-mail. */
export async function garantirEmpresa(
  admin: SupabaseClient,
  organizationId: string,
  userId: string,
  contato: Pick<ContactParaCrm, "email">,
  empresaIdInformada: string | null,
): Promise<string | null> {
  if (empresaIdInformada) return empresaIdInformada;

  const dominio = dominioDoEmail(contato.email);
  if (!dominio) return null;

  const { data: existente } = await admin
    .from("companies")
    .select("id")
    .eq("organization_id", organizationId)
    .ilike("website", `%${dominio}%`)
    .limit(1)
    .maybeSingle();
  if (existente) return (existente as { id: string }).id;

  const { data: nova, error } = await admin
    .from("companies")
    .insert({
      organization_id: organizationId,
      user_id: userId,
      name: nomeDoDominio(dominio),
      website: `https://${dominio}`,
      source: "oracle_v2",
      description: "Empresa criada automaticamente pelo dossie Oracle v2 (dominio do decisor).",
    })
    .select("id")
    .maybeSingle();
  if (error || !nova) return null;
  return (nova as { id: string }).id;
}

/**
 * Primeira etapa aberta do funil do usuario. `deal_stages` e por `user_id`
 * (o app cria as etapas de cada usuario), por isso o seed usa `_user_id`.
 */
export async function primeiraEtapaAberta(
  admin: SupabaseClient,
  userId: string,
): Promise<string | null> {
  const buscar = async (): Promise<string | null> => {
    const { data } = await admin
      .from("deal_stages")
      .select("id")
      .eq("user_id", userId)
      .eq("type", "open")
      .order("position", { ascending: true })
      .limit(1)
      .maybeSingle();
    return data ? (data as { id: string }).id : null;
  };

  const existente = await buscar();
  if (existente) return existente;

  const { error } = await admin.rpc("create_default_deal_stages", { _user_id: userId });
  if (error) return null;
  return await buscar();
}

/** Cria o card (negocio) na primeira etapa aberta. */
export async function criarCard(
  admin: SupabaseClient,
  ctx: {
    organizationId: string;
    userId: string;
    stakeholderId: string;
    companyId: string | null;
    titulo: string;
    observacao?: string | null;
  },
): Promise<string | null> {
  const stageId = await primeiraEtapaAberta(admin, ctx.userId);
  if (!stageId) return null;

  const { data, error } = await admin
    .from("deals")
    .insert({
      organization_id: ctx.organizationId,
      user_id: ctx.userId,
      stage_id: stageId,
      title: ctx.titulo,
      description: ctx.observacao ?? null,
      company_id: ctx.companyId,
      stakeholder_id: ctx.stakeholderId,
      tags: ["oracle_v2"],
    })
    .select("id")
    .maybeSingle();
  if (error || !data) return null;
  return (data as { id: string }).id;
}

/** Registra na trilha do card o que o push fez. */
export async function registrarAtividade(
  admin: SupabaseClient,
  dealId: string,
  userId: string,
  titulo: string,
  metadata: Record<string, unknown>,
): Promise<void> {
  await admin.from("deal_activities").insert({
    deal_id: dealId,
    user_id: userId,
    type: "system",
    title: titulo,
    metadata,
  });
}

/** Le estagio e titulo de um card local. `null` quando nao existe mais. */
export async function lerCardLocal(
  admin: SupabaseClient,
  dealId: string,
): Promise<{ id: string; stage_id: string; title: string } | null> {
  const { data } = await admin
    .from("deals")
    .select("id, stage_id, title")
    .eq("id", dealId)
    .maybeSingle();
  return data ? (data as { id: string; stage_id: string; title: string }) : null;
}

/** Muda o estagio do card. Equivale ao `updateCardStage` do Bitrix. */
export async function moverCardParaEtapa(
  admin: SupabaseClient,
  dealId: string,
  stageId: string,
): Promise<boolean> {
  const { error } = await admin.from("deals").update({ stage_id: stageId }).eq("id", dealId);
  return !error;
}

/** Le contato local do funil. `null` quando nao existe mais. */
export async function lerStakeholderLocal(
  admin: SupabaseClient,
  stakeholderId: string,
): Promise<{
  id: string;
  full_name: string;
  role: string | null;
  email: string | null;
  phone: string | null;
  company_id: string | null;
} | null> {
  const { data } = await admin
    .from("stakeholders")
    .select("id, full_name, role, email, phone, company_id")
    .eq("id", stakeholderId)
    .maybeSingle();
  return data ? (data as never) : null;
}