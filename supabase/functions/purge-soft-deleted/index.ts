import { createClient } from "npm:@supabase/supabase-js@2.49.4";
import { isCronAuthorized } from "../_shared/cron-auth.ts";
import { respostaDeErro } from "../_shared/erro-resposta.ts";
import { logErro } from "../_shared/log-estruturado.ts";

/**
 * Expurga permanentemente registros na lixeira há mais de 30 dias (ADR-008).
 * Executado por cron (pg_cron → pg_net). Usa service role para chamar a
 * função SECURITY DEFINER `purge_soft_deleted`, que não é exposta a usuários.
 *
 * Sem CORS: função server-to-server (cron), nunca chamada de browser — CORS
 * não se aplica. (Correção da etapa 178: o comentário anterior afirmava que
 * `npm:@supabase/supabase-js@2.49.4/cors` "nem existe como subpath do pacote"; ele
 * existe — a v2.119.2 declara `"./cors"` em `exports`. O motivo de esta função
 * não montar CORS é só não ser chamada de navegador.)
 *
 * Erros no formato único de `_shared/erro-resposta.ts` (etapas 179/180): o 401
 * saía como texto puro, que quem integra não conseguia tratar junto dos demais.
 */
const ESCOPO = "purge-soft-deleted";

Deno.serve(async (req) => {
  // Gate por bearer do service role: sem isso, qualquer requisição
  // não-autenticada na URL pública desta função dispara uma exclusão
  // permanente e irreversível de dados de todos os usuários — a função não
  // tinha NENHUMA checagem de autenticação.
  if (!isCronAuthorized(req)) {
    return respostaDeErro({
      status: 401,
      codigo: "unauthorized",
      mensagem: "Credencial de serviço ausente ou inválida.",
      escopo: ESCOPO,
    });
  }

  try {
    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    );

    const { error } = await supabase.rpc("purge_soft_deleted");
    if (error) throw error;

    return new Response(
      JSON.stringify({ ok: true, purged_at: new Date().toISOString() }),
      { headers: { "Content-Type": "application/json" }, status: 200 },
    );
  } catch (e) {
    // A mensagem do banco vai para o log com a correlação, não para o corpo
    // (etapa 180): nome de função e de tabela não precisam sair daqui.
    logErro(
      ESCOPO,
      "expurgo_falhou",
      { detalheInterno: e instanceof Error ? e.message : String(e) },
      req,
    );
    return respostaDeErro({
      status: 500,
      codigo: "expurgo_falhou",
      mensagem: "Falha ao expurgar registros na lixeira.",
      detalheInterno: e,
      escopo: ESCOPO,
    });
  }
});
