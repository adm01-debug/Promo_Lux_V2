// Coleta automática de sinais de intenção a partir de notícias (gap D5).
//
// O gap D5 pedia "funding rounds, hiring, layoffs, exec changes" chegando
// sozinhos. Até aqui só `tech_adoption` era automático: `hiring` e `funding`
// dependiam de alguém digitar o sinal em `IntentSignalsView`.
//
// Fonte: RSS público do Google News (sem chave de API, nada a configurar).
// Cada tipo tem a sua consulta; o texto devolvido é classificado de forma
// determinística em `_shared/news-signals.ts` (testado sem rede).
//
// Modos:
//   * usuário: POST { company_id } — coleta a empresa pedida (valida org);
//   * cron:    POST {} — pega as N empresas com coleta mais antiga.
//
// O RSS é conteúdo de terceiros: só o título/link/fonte da notícia é gravado,
// nunca HTML executável — a UI trata o link como dado não confiável.

import {
  createClient,
  type SupabaseClient,
} from "https://esm.sh/@supabase/supabase-js@2.49.4";
import { corsPara } from "../_shared/cors.ts";
import { isCronAuthorized } from "../_shared/cron-auth.ts";
import { validarCorpo } from "../_shared/contrato.ts";
import { CorpoColetaDeNoticias } from "./schema.ts";
import {
  extrairSinais,
  montarConsultas,
  urlFeedGoogleNews,
  type ConsultaNoticia,
  type SinalNoticia,
} from "../_shared/news-signals.ts";
import { respostaDeErro } from "../_shared/erro-resposta.ts";
import { logErro } from "../_shared/log-estruturado.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

const TIPOS = ["news", "hiring", "funding", "layoffs", "exec_change"] as const;
const LOTE_PADRAO = 3;
const LOTE_MAX = 10;
const TIMEOUT_FETCH_MS = 9_000;
const JANELA_DIAS = 30;
const TETO_SINAIS_POR_EMPRESA = 25;

function responder(
  cors: Record<string, string>,
  status: number,
  body: unknown,
) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...cors },
  });
}

interface Empresa {
  id: string;
  name: string;
  organization_id: string;
  user_id: string;
}

/** Busca o feed de uma consulta. Falha de rede vira lista vazia, não aborta o lote. */
async function buscarFeed(consulta: ConsultaNoticia): Promise<SinalNoticia[]> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_FETCH_MS);
  try {
    const resp = await fetch(urlFeedGoogleNews(consulta.consulta), {
      signal: ctrl.signal,
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; LUX-NewsSignals/1.0)",
        Accept: "application/rss+xml, application/xml;q=0.9, */*;q=0.8",
      },
      redirect: "follow",
    });
    if (!resp.ok) return [];
    const xml = await resp.text();
    return extrairSinais(xml, consulta, { janelaDias: JANELA_DIAS });
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

interface ResultadoEmpresa {
  company_id: string;
  company_name: string;
  inseridos: number;
  ignorados: number;
  erro?: string;
}

async function coletarEmpresa(
  admin: SupabaseClient,
  empresa: Empresa,
): Promise<ResultadoEmpresa> {
  const consultas = montarConsultas(empresa.name.replace(/"/g, " "));
  if (consultas.length === 0) {
    return {
      company_id: empresa.id,
      company_name: empresa.name,
      inseridos: 0,
      ignorados: 0,
      erro: "nome_vazio",
    };
  }

  const coletados: SinalNoticia[] = [];
  for (const consulta of consultas) {
    const sinais = await buscarFeed(consulta);
    coletados.push(...sinais);
  }

  // Deduplicação contra o que já existe: mesma empresa, mesmos tipos, 90 dias.
  const desde = new Date(Date.now() - 90 * 24 * 3600 * 1000).toISOString();
  const { data: existentes } = await admin
    .from("intent_signals")
    .select("signal, metadata")
    .eq("company_id", empresa.id)
    .in("type", [...TIPOS])
    .gte("created_at", desde);

  const urlsVistas = new Set<string>();
  const titulosVistos = new Set<string>();
  for (const linha of existentes ?? []) {
    const meta = (linha as { metadata?: { url?: string } }).metadata;
    if (meta?.url) urlsVistas.add(meta.url);
    const titulo = (linha as { signal?: string }).signal;
    if (titulo) titulosVistos.add(titulo.toLowerCase());
  }

  const novos: SinalNoticia[] = [];
  const chavesDesteLote = new Set<string>();
  for (const sinal of coletados) {
    if (novos.length >= TETO_SINAIS_POR_EMPRESA) break;
    const titulo = sinal.signal.toLowerCase();
    if (
      urlsVistas.has(sinal.metadata.url) ||
      titulosVistos.has(titulo) ||
      chavesDesteLote.has(titulo)
    )
      continue;
    chavesDesteLote.add(titulo);
    novos.push(sinal);
  }

  if (novos.length === 0) {
    await admin
      .from("companies")
      .update({ last_news_collect_at: new Date().toISOString() })
      .eq("id", empresa.id);
    return {
      company_id: empresa.id,
      company_name: empresa.name,
      inseridos: 0,
      ignorados: coletados.length,
    };
  }

  const linhas = novos.map((sinal) => ({
    user_id: empresa.user_id,
    organization_id: empresa.organization_id,
    company_id: empresa.id,
    company_name: empresa.name,
    type: sinal.tipo,
    signal: sinal.signal,
    strength: sinal.strength,
    details: sinal.details,
    metadata: sinal.metadata,
  }));

  const { error: erroInsert } = await admin
    .from("intent_signals")
    .insert(linhas);
  if (erroInsert) {
    return {
      company_id: empresa.id,
      company_name: empresa.name,
      inseridos: 0,
      ignorados: coletados.length,
      erro: erroInsert.message,
    };
  }

  await admin
    .from("companies")
    .update({ last_news_collect_at: new Date().toISOString() })
    .eq("id", empresa.id);

  return {
    company_id: empresa.id,
    company_name: empresa.name,
    inseridos: linhas.length,
    ignorados: coletados.length - linhas.length,
  };
}

Deno.serve(async (req) => {
  const cors = corsPara(req);
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  const json = (status: number, body: unknown) => responder(cors, status, body);

  const cron = isCronAuthorized(req);

  // Corpo vazio é chamada válida: o cron manda `{}` (modo lote).
  const validado = await validarCorpo(req, CorpoColetaDeNoticias, {
    escopo: "news-signals-collect",
    headers: cors,
    corpoVazioComoObjeto: true,
  });
  if (!validado.ok) return validado.resposta;
  const body = validado.dados;

  const admin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);
  const limite = Math.min(
    Math.max(Number(body.limite) || LOTE_PADRAO, 1),
    LOTE_MAX,
  );

  if (!cron) {
    const authHeader = req.headers.get("authorization");
    if (!authHeader) return json(401, { error: "Unauthorized" });
    const anonClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      global: { headers: { authorization: authHeader } },
    });
    const {
      data: { user },
      error: authErr,
    } = await anonClient.auth.getUser();
    if (authErr || !user) return json(401, { error: "Unauthorized" });

    const companyId = body.company_id?.trim();
    if (!companyId) return json(400, { error: "company_id obrigatório" });

    const { data: vinculos } = await admin
      .from("organization_members")
      .select("organization_id")
      .eq("user_id", user.id)
      .is("deleted_at", null);
    const orgs = (vinculos ?? []).map(
      (v: { organization_id: string }) => v.organization_id,
    );
    if (orgs.length === 0) return json(403, { error: "Sem organização" });

    const orgAlvo = body.organization_id?.trim();
    if (orgAlvo && !orgs.includes(orgAlvo))
      return json(403, { error: "organization_forbidden" });

    // A empresa tem de ser de uma organização do usuário: sem este filtro,
    // mandar o id de empresa alheia gravaria sinais no tenant errado.
    const { data: empresa } = await admin
      .from("companies")
      .select("id, name, organization_id, user_id")
      .eq("id", companyId)
      .in("organization_id", orgAlvo ? [orgAlvo] : orgs)
      .is("deleted_at", null)
      .maybeSingle();

    if (!empresa) return json(404, { error: "company_not_found" });

    const resultado = await coletarEmpresa(admin, empresa as Empresa);
    if (resultado.erro) return json(500, { error: resultado.erro, resultado });
    return json(200, { resultado });
  }

  // Modo cron/administrativo: lote com as empresas de coleta mais antiga.
  let consulta = admin
    .from("companies")
    .select("id, name, organization_id, user_id")
    .is("deleted_at", null)
    .not("name", "is", null)
    .order("last_news_collect_at", { ascending: true, nullsFirst: true })
    .limit(limite);

  if (body.company_id) consulta = consulta.eq("id", body.company_id);

  const { data: empresas, error: erroEmpresas } = await consulta;
  if (erroEmpresas)
    logErro(
      "news-signals-collect",
      "consulta_falhou",
      { detalheInterno: erroEmpresas.message },
      req,
    );
  if (erroEmpresas)
    respostaDeErro({
      status: 500,
      codigo: "consulta_falhou",
      mensagem: "Não foi possível concluir a operação.",
      detalheInterno: erroEmpresas.message,
      escopo: "news-signals-collect",
    });

  const resultados: ResultadoEmpresa[] = [];
  for (const empresa of (empresas ?? []) as Empresa[]) {
    resultados.push(await coletarEmpresa(admin, empresa));
  }

  return json(200, {
    empresas: resultados.length,
    inseridos: resultados.reduce((soma, r) => soma + r.inseridos, 0),
    resultados,
  });
});
