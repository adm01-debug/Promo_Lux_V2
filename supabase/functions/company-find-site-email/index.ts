// ============================================================================
// company-find-site-email
// Botao "Buscar contato no site" da ficha da empresa (E078, decisao D22 opcao A).
//
// A regra de negocio ja existia: `_shared/site-email.ts` baixa a home, segue os
// links de contato e escolhe o melhor e-mail. So o motor de workflow a chamava
// (`workflow-engine/execucao.ts`), entao na ficha nao havia como pedir.
//
// Duas operacoes, uma por vez:
//   { company_id }                    -> grava o e-mail achado, se o campo estiver vazio
//   { company_id, dry_run: true }     -> so devolve o que seria gravado
//
// Nunca sobrescreve e-mail existente: o que foi digitado por uma pessoa vale
// mais que o achado no site (mesma guarda do motor).
// ============================================================================
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { corsPara } from "../_shared/cors.ts";
import { validarCorpo } from "../_shared/contrato.ts";
import { z } from "https://esm.sh/zod@3.23.8";
import { getUserOrgIds } from "../_shared/org-membership.ts";
import { emailDoSite, hostDoSite } from "../_shared/site-email.ts";

function json(req: Request, corpo: unknown, status = 200): Response {
  return new Response(JSON.stringify(corpo), {
    status,
    headers: { ...corsPara(req), "Content-Type": "application/json" },
  });
}

const CorpoBusca = z.object({
  company_id: z.string().min(1, "company_id_obrigatorio"),
  dry_run: z.boolean().optional(),
});

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsPara(req) });
  if (req.method !== "POST") return json(req, { error: "method_not_allowed" }, 405);

  const authHeader = req.headers.get("Authorization") ?? "";
  if (!authHeader) return json(req, { error: "unauthorized" }, 401);

  const validado = await validarCorpo(req, CorpoBusca, {
    escopo: "company-find-site-email",
    headers: corsPara(req),
  });
  if (!validado.ok) return validado.resposta;
  const companyId = validado.dados.company_id;
  const dryRun = validado.dados.dry_run === true;

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;

  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authHeader } },
  });
  const { data: auth, error: authErr } = await userClient.auth.getUser();
  if (authErr || !auth?.user) return json(req, { error: "unauthorized" }, 401);

  const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });
  const orgIds = await getUserOrgIds(admin, auth.user.id);
  if (orgIds.length === 0) return json(req, { error: "sem_organizacao" }, 403);

  const { data: empresa, error: selErr } = await admin
    .from("companies")
    .select("id, organization_id, website, email")
    .eq("id", companyId)
    .in("organization_id", orgIds)
    .maybeSingle();
  if (selErr) return json(req, { error: "falha_leitura_empresa", detail: selErr.message }, 500);
  if (!empresa) return json(req, { error: "empresa_nao_encontrada" }, 404);

  const site = (empresa.website ?? "").trim();
  if (!hostDoSite(site)) {
    return json(req, { error: "sem_site", detail: "A empresa nao tem site cadastrado." }, 422);
  }

  // Ja tem e-mail: nao gasta requisicao nem sobrescreve.
  if (typeof empresa.email === "string" && empresa.email.trim()) {
    return json(req, { encontrado: null, gravado: false, motivo: "campo_ja_preenchido" });
  }

  const encontrado = await emailDoSite(site, { timeoutMs: 6000, maxPaginas: 3 });
  if (!encontrado) return json(req, { encontrado: null, gravado: false, motivo: "nao_encontrado" });
  if (dryRun) return json(req, { encontrado, gravado: false, motivo: "dry_run" });

  const { error: updErr } = await admin
    .from("companies")
    .update({ email: encontrado })
    .eq("id", companyId)
    .eq("organization_id", empresa.organization_id);
  if (updErr) return json(req, { error: "falha_gravar_email", detail: updErr.message }, 500);

  return json(req, { encontrado, gravado: true });
});
