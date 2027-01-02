import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";
import { getClientIp } from "../_shared/request-ip.ts";
import { corsPara } from "../_shared/cors.ts";
import { respostaJsonInvalido, validarValor } from "../_shared/contrato.ts";
import { CorpoErroDeCliente, MAX_UA } from "./schema.ts";
import { respostaDeErro } from "../_shared/erro-resposta.ts";
import { logErro } from "../_shared/log-estruturado.ts";
import { limparDadoPessoal } from "../_shared/dado-pessoal.ts";

/**
 * error-report — coletor de erro do navegador (etapa 291).
 *
 * O plano pedia "instalar monitoramento de erro", o que implica escolher
 * fornecedor e cadastrar chave. Esta function faz o mesmo papel sem terceiro e
 * sem segredo no bundle: `src/main.tsx` manda o erro nao tratado para ca, e a
 * gravacao acontece com `service_role`, que nunca sai do servidor.
 *
 * Portao: a chave publicavel (anon) e obrigatoria. Ela nao e segredo — esta no
 * bundle por definicao —, mas `verify_jwt = true` ja recusa chamada sem JWT
 * valido e mantem fora qualquer script sem chave. Contra inundacao:
 *   1. teto por IP na janela (mesma tabela de rate limit do login, etapa 036);
 *   2. corpo truncado em 8 KB;
 *   3. `fingerprint` calculada aqui, para agrupar o mesmo erro repetido.
 */

const MAX_BODY = 8 * 1024;
const WINDOW_MINUTES = 15;
const MAX_PER_IP = 30;

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

/** Agrupa o mesmo erro: origem + mensagem normalizada (sem IDs e numeros). */
async function fingerprintar(origem: string, message: string): Promise<string> {
  const normalizada = message
    .replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, "<uuid>")
    .replace(/\d+/g, "<n>")
    .slice(0, 200);
  const bytes = new TextEncoder().encode(`${origem}|${normalizada}`);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")
    .slice(0, 32);
}

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsPara(req) });
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);

  try {
    const raw = await req.text();
    if (raw.length > MAX_BODY) return json({ error: "payload_too_large" }, 413);

    // O corpo já foi lido para medir o tamanho, então a validação recebe o
    // valor em vez da Request (`validarValor` em vez de `validarCorpo`).
    // E503: `req` segue para a camada para que a falha leve a marca de tráfego
    // de teste (`x-test`) e o rastreio ao log/painel.
    const opcoesContrato = { escopo: "error-report", headers: corsPara(req), req };
    let bruto: unknown;
    try {
      bruto = JSON.parse(raw);
    } catch {
      return respostaJsonInvalido(opcoesContrato);
    }

    const validado = validarValor(bruto, CorpoErroDeCliente, opcoesContrato);
    if (!validado.ok) return validado.resposta;
    const body = validado.dados;
    const { message, origem, edge_function, trace_id, codigo_http } = body;

    const callerIp = getClientIp(req) ?? "unknown";
    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    );

    // Teto por IP reaproveita a contagem atomica da etapa 037/036. `client-errors`
    // e um namespace proprio: nao consome a cota de login.
    const { data: limite } = await supabaseAdmin.rpc("check_auth_rate_limit", {
      p_identifier: `error-report|${callerIp}`,
      p_max_attempts: MAX_PER_IP,
      p_window_minutes: WINDOW_MINUTES,
    });
    const resultado = (limite ?? {}) as { locked?: boolean; alreadyLocked?: boolean };
    if (resultado.alreadyLocked) {
      return json({ error: "rate_limited" }, 429);
    }

    // Sessao e opcional: no erro fatal de carregamento ainda nao ha usuario.
    // E156: quando quem chama e outra funcao do servidor (origem 'edge', com
    // service_role), nao ha usuario a procurar — seguir ali so geraria erro.
    let actorId: string | null = null;
    let organizationId: string | null = null;
    const auth = req.headers.get("Authorization") ?? "";
    const chaveDeServico = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
    const chamadaDoServidor = origem === "edge" || (chaveDeServico && auth === `Bearer ${chaveDeServico}`);
    if (!chamadaDoServidor && auth.startsWith("Bearer ")) {
      const { data: usuario } = await supabaseAdmin.auth.getUser(auth.slice(7));
      actorId = usuario?.user?.id ?? null;
      if (actorId) {
        const { data: vinculo } = await supabaseAdmin
          .from("organization_members")
          .select("organization_id")
          .eq("user_id", actorId)
          .limit(1)
          .maybeSingle();
        organizationId = (vinculo as { organization_id?: string } | null)?.organization_id ?? null;
      }
    }

    // E325: mensagem, stack e url sao texto livre que o navegador mandou — podem
    // carregar e-mail, CPF/CNPJ, telefone ou token. Grava o limpo (mascarado) e
    // calcula a fingerprint com o texto limpo, para o agrupamento nao mudar.
    const messageLimpa = limparDadoPessoal(message);
    const { error } = await supabaseAdmin.from("client_error_reports").insert({
      message: messageLimpa,
      stack: body.stack ? limparDadoPessoal(body.stack) : body.stack,
      origem,
      edge_function,
      trace_id,
      codigo_http,
      url: body.url ? limparDadoPessoal(body.url) : body.url,
      user_agent: (req.headers.get("user-agent") ?? "").trim()
        ? (req.headers.get("user-agent") as string).slice(0, MAX_UA)
        : body.user_agent,
      organization_id: organizationId,
      actor_id: actorId,
      ip: callerIp,
      fingerprint: await fingerprintar(origem, messageLimpa),
    });
    if (error) throw error;

    // 204: nada para o cliente fazer com a resposta.
    return new Response(null, { status: 204, headers: corsPara(req) });
  } catch (err) {
    logErro("error-report", "consulta_falhou", { detalheInterno: err instanceof Error ? err.message : String(err) }, req);
    return respostaDeErro({
      status: 500, codigo: "consulta_falhou",
      mensagem: "Não foi possível concluir a operação.",
      detalheInterno: (err as Error).message, escopo: "error-report",
    });
  }
});