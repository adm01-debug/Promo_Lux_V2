import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";
import { respostaDeErro } from "../_shared/erro-resposta.ts";
import { logErro } from "../_shared/log-estruturado.ts";
import { CABECALHOS_SDK } from "../_shared/cors.ts";

const ALLOWED_ORIGINS = [
  "https://promo-lux-v2.vercel.app",
  "http://localhost:8080",
  "http://localhost:8081",
  "http://localhost:8082",
  "http://localhost:5173",
  "http://127.0.0.1:8080",
  "http://127.0.0.1:8081",
  "http://127.0.0.1:8082",
  "http://127.0.0.1:5173",
];

function corsFor(req: Request) {
  const origin = req.headers.get("Origin") ?? "";
  const allowed = ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0];
  return {
    "Access-Control-Allow-Origin": allowed,
    "Access-Control-Allow-Headers": CABECALHOS_SDK,
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Vary": "Origin",
  };
}

// Endpoint admin: lista companies de TODAS as orgs.
//
// Autorizacao por JWT + papel `admin`. Antes usava um token compartilhado
// (`ADMIN_LIST_TOKEN`) lido pelo front via `VITE_ADMIN_LIST_TOKEN`; toda env
// `VITE_*` e inlinada no bundle JS publico em build time, entao o token era
// legivel por qualquer visitante e liberava este endpoint com service_role.
// Nao ha mais segredo compartilhado: a autorizacao e o JWT do usuario.
serve(async (req) => {
  const corsHeaders = corsFor(req);
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const supabaseUser = createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_ANON_KEY") ?? Deno.env.get("SUPABASE_PUBLISHABLE_KEY") ?? "",
    { global: { headers: { Authorization: authHeader } } }
  );

  const { data: { user }, error: userErr } = await supabaseUser.auth.getUser();
  if (userErr || !user) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  // Listar companies exige ser `admin` em alguma organizacao. O escopo, porem,
  // e restrito a ESSAS organizacoes: qualquer usuario autenticado pode criar uma
  // organizacao nova (o trigger handle_new_organization o torna admin dela), entao
  // aceitar "admin em qualquer org" liberava a base inteira de todas as outras.
  const { data: adminRows, error: adminErr } = await supabaseUser
    .from("organization_members")
    .select("organization_id")
    .eq("user_id", user.id)
    .eq("role", "admin");

  const orgIds = [...new Set((adminRows ?? []).map((r) => r.organization_id as string))];

  if (adminErr || orgIds.length === 0) {
    return new Response(JSON.stringify({ error: "Forbidden" }), {
      status: 403,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  const url = new URL(req.url);
  const limit = Math.min(Number(url.searchParams.get("limit") ?? 500), 1000);
  const offset = Math.max(Number(url.searchParams.get("offset") ?? 0), 0);
  const search = url.searchParams.get("q")?.trim();

  const supabaseAdmin = createClient(
    Deno.env.get("SUPABASE_URL") ?? "",
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
  );

  // Service-role bypassa RLS — por isso o filtro por organizacao e obrigatorio
  // aqui: e ele, e nao a RLS, que impede ler a base de outras orgs.
  // companies.organization_id nao tem FK formal para organizations, entao nao
  // da pra embed via PostgREST — listamos companies direto e devolvemos os
  // nomes das orgs separadamente.
  let query = supabaseAdmin
    .from("companies")
    .select("id, name, sector, location, ipc_score, enriched, starred, organization_id, created_at", { count: "exact" })
    .in("organization_id", orgIds)
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1);

  if (search) {
    // `.or()` do PostgREST tem sintaxe propria: virgula e parenteses separam
    // filtros. Texto do usuario com esses caracteres injetaria filtros extras,
    // entao removemos os delimitadores antes de interpolar.
    const termo = search.replace(/[,()*\\]/g, " ").trim();
    if (termo) {
      query = query.or(`name.ilike.%${termo}%,sector.ilike.%${termo}%,location.ilike.%${termo}%`);
    }
  }

  const { data, error, count } = await query;

  if (error) {
    logErro("admin-list-companies", "consulta_falhou", { detalheInterno: error instanceof Error ? error.message : String(error) }, req);
    return respostaDeErro({
      status: 500,
      codigo: "consulta_falhou",
      mensagem: "Falha ao listar as empresas.",
      headers: corsHeaders,
      detalheInterno: error,
      escopo: "admin-list-companies",
    });
  }

  // Nomes das orgs vem do banco (o front nao guarda lista de id -> nome no
  // pacote publico). companies.organization_id nao tem FK, entao buscamos aqui.
  let organizations: { id: string; name: string }[];
  {
    const { data: orgs, error: orgsErr } = await supabaseAdmin
      .from("organizations")
      .select("id, name")
      .in("id", orgIds);
    if (orgsErr) {
      logErro("admin-list-companies", "consulta_falhou", { detalheInterno: orgsErr.message }, req);
      return respostaDeErro({
        status: 500, codigo: "consulta_falhou",
        mensagem: "Não foi possível concluir a operação.",
        detalheInterno: orgsErr.message, escopo: "admin-list-companies",
      });;
    }
    organizations = (orgs ?? []) as { id: string; name: string }[];
  }

  return new Response(JSON.stringify({ total: count, count: data?.length ?? 0, companies: data ?? [], organizations }), {
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
});
