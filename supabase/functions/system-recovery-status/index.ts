// system-recovery-status — Rodada #26
// Retorna panorama consolidado de crons, filas e snapshots para diagnóstico de DR.
// Admin-only (valida has_role via JWT do usuário).
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.4";
import { respostaDeErro } from "../_shared/erro-resposta.ts";
import { logErro } from "../_shared/log-estruturado.ts";
import { corsPara } from "../_shared/cors.ts";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsPara(req) });

  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  const userClient = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_ANON_KEY")!,
    { global: { headers: { Authorization: authHeader } } },
  );

  const token = authHeader.replace("Bearer ", "");
  const { data: claims, error: authErr } = await userClient.auth.getUser(token);
  if (authErr || !claims?.user) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  const userId = claims.user.id;
  const { data: isAdmin } = await userClient.rpc("has_role", { _user_id: userId, _role: "admin" });
  if (isAdmin !== true) {
    return new Response(JSON.stringify({ error: "Forbidden — admin only" }), {
      status: 403,
      headers: { "Content-Type": "application/json" },
    });
  }

  const admin = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );
  const { data, error } = await admin.rpc("system_recovery_health");
  if (error) {
    logErro("system-recovery-status", "consulta_falhou", { detalheInterno: error.message }, req);
    return respostaDeErro({
      status: 500,
      codigo: "consulta_falhou",
      mensagem: "Falha ao consultar a saude do sistema.",
      headers: corsPara(req),
      detalheInterno: error,
      escopo: "system-recovery-status",
    });
  }

  return new Response(JSON.stringify({ ok: true, health: data }), {
    headers: { "Content-Type": "application/json" },
  });
});
