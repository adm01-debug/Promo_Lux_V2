import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";
import { corsPara, type CorsHeaders } from "../_shared/cors.ts";
import { logEstruturado } from "../_shared/log-estruturado.ts";
import { gerarRelatorio } from "../public-api/reports.ts";
import { validarValor } from "../_shared/contrato.ts";
import { CorpoBiEmbed } from "./schema.ts";

/**
 * F8 - BI embutido.
 *
 * O cliente cola um `<iframe src="https://<app>/embed/bi?t=<token>">` no site
 * dele. A pagina `/embed/bi` chama esta function com o token; aqui o token vira
 * organizacao (via `resolve_bi_embed_token`, SECURITY DEFINER) e os numeros saem
 * de `public-api/reports.ts` — a MESMA implementacao da API publica, para o
 * painel e a API nunca divergirem.
 *
 * Sem JWT: o embed e anonimo por definicao. A credencial e o token, que so da
 * leitura agregada da propria organizacao e pode ser revogado a qualquer momento.
 * CORS por origem exata (`corsPara`): quem chama e a pagina do proprio app.
 */
const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

const admin = createClient(SUPABASE_URL, SERVICE_ROLE, {
  auth: { persistSession: false, autoRefreshToken: false },
});

interface Corpo {
  token?: unknown;
  relatorio?: unknown;
}

function json(body: unknown, status: number, cors: CorsHeaders) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...cors, "Content-Type": "application/json" },
  });
}

async function hashToken(token: string): Promise<string> {
  const bytes = new TextEncoder().encode(token);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

Deno.serve(async (req) => {
  const cors = corsPara(req);
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });

  const url = new URL(req.url);
  let corpo: Corpo = {};
  if (req.method === "POST")
    corpo = (await req.json().catch(() => ({}))) as Corpo;
  else if (req.method !== "GET")
    return json({ error: "method_not_allowed" }, 405, cors);

  const tokenBruto = corpo.token ?? url.searchParams.get("t");

  if (typeof tokenBruto !== "string" || tokenBruto.trim().length < 20) {
    return json({ error: "token_invalido" }, 401, cors);
  }
  // O corpo ja foi lido acima (ele tem precedencia sobre a query), entao a
  // validacao recebe o valor em vez da Request.
  const validado = validarValor(
    { relatorio: corpo.relatorio ?? url.searchParams.get("r") ?? undefined },
    CorpoBiEmbed,
    { escopo: "bi-embed", headers: cors },
  );
  if (!validado.ok) return validado.resposta;
  const relatorioBruto = validado.dados.relatorio;

  const { data: resolvido, error: erroToken } = await admin.rpc(
    "resolve_bi_embed_token",
    {
      _token_hash: await hashToken(tokenBruto.trim()),
    },
  );
  if (erroToken) {
    logEstruturado(
      "bi-embed",
      "error",
      "falha ao resolver token",
      { code: erroToken.code },
      req,
    );
    return json({ error: "token_indisponivel" }, 503, cors);
  }
  const linha = Array.isArray(resolvido) ? resolvido[0] : null;
  if (!linha) return json({ error: "token_invalido" }, 401, cors);

  const permitidos = (linha.allowed_reports ?? []) as string[];
  if (!permitidos.includes(relatorioBruto)) {
    return json(
      { error: "relatorio_nao_autorizado", aceitos: permitidos },
      403,
      cors,
    );
  }

  const { data, erro } = await gerarRelatorio(
    admin,
    relatorioBruto,
    "organization_id",
    linha.organization_id as string,
  );
  if (erro) {
    logEstruturado(
      "bi-embed",
      "warn",
      "relatorio falhou",
      { relatorio: relatorioBruto, erro },
      req,
    );
    return json({ error: "relatorio_indisponivel", detail: erro }, 503, cors);
  }

  return json({ relatorio: relatorioBruto, dados: data }, 200, cors);
});
