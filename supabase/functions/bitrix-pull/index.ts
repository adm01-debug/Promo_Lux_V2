// ============================================================================
// bitrix-pull
// Sentido que faltava: traz do Bitrix para o app. O `oracle-push-bitrix` so
// empurrava, entao o que a equipe mudava no CRM (estagio do card, nome do
// contato) nunca voltava e o app ficava com a informacao de quando o contato
// foi enviado, nao com a de hoje.
//
// O que o pull NAO faz, de proposito:
//  - nao apaga nem cria contato: card apagado no CRM entra em `missing`, sem
//    tocar no banco (apagar por causa do CRM e decisao de negocio);
//  - nao sobrescreve e-mail, telefone, cargo ou departamento: esses vem da
//    Lusha, e um sync apagaria o enriquecimento pago;
//  - nao faz nada sem `bitrix_*_id`: sem pareamento certo, nao ha pull.
//
// Chamavel de duas formas:
//  - por usuario (`Authorization: Bearer <jwt>`): so a propria organizacao;
//  - pelo cron (`x-cron-secret`): todas as organizacoes, em lotes.
// ============================================================================
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { z } from "https://esm.sh/zod@3.23.8";
import { corsPara } from "../_shared/cors.ts";
import { isCronAuthorized } from "../_shared/cron-auth.ts";
import {
  checkCircuitBreaker,
  reportFailure,
  reportSuccess,
} from "../_shared/circuit-breaker.ts";
import { getUserOrgIds } from "../_shared/org-membership.ts";
import {
  aplicarMudancas,
  calcularMudancas,
  lerCard,
  lerContato,
  type ContatoDoApp,
} from "../_shared/bitrix-pull.ts";

const CorpoSchema = z
  .object({
    // Limite baixo de proposito: cada contato custa duas chamadas ao Bitrix e o
    // webhook tem cota diaria por conta.
    limite: z.number().int().min(1).max(100).default(50),
    // Sem isso, so contatos que nunca foram conferidos ou que mudaram depois da
    // ultima conferencia entram na fila.
    forcar: z.boolean().default(false),
  })
  .strict();

const SELECT =
  "id, bitrix_contact_id, bitrix_card_id, full_name, bitrix_stage_id, bitrix_synced_at, organization_id";

function json(status: number, corpo: unknown, req: Request) {
  return new Response(JSON.stringify(corpo), {
    status,
    headers: { ...corsPara(req), "Content-Type": "application/json" },
  });
}

serve(async (req) => {
  if (req.method === "OPTIONS")
    return new Response(null, { headers: corsPara(req) });
  if (req.method !== "POST")
    return json(405, { error: "method_not_allowed" }, req);

  const correlationId = crypto.randomUUID();
  const admin = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
    { auth: { persistSession: false } },
  );

  const entrada = CorpoSchema.safeParse(await req.json().catch(() => null));
  if (!entrada.success) {
    const primeira = entrada.error.issues[0];
    return json(
      400,
      {
        error: primeira?.message ?? "corpo_invalido",
        campo: primeira?.path?.[0] ?? null,
      },
      req,
    );
  }
  const { limite, forcar } = entrada.data;

  if (!Deno.env.get("BITRIX_WEBHOOK_BASE")) {
    return json(
      503,
      { error: "bitrix_not_configured", detail: "BITRIX_WEBHOOK_BASE ausente" },
      req,
    );
  }

  let orgIds: string[] | null = null;
  const peloCron = isCronAuthorized(req);

  if (!peloCron) {
    const authHeader = req.headers.get("Authorization") ?? "";
    if (!authHeader.startsWith("Bearer "))
      return json(401, { error: "unauthorized" }, req);
    const userClient = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      {
        global: { headers: { Authorization: authHeader } },
        auth: { persistSession: false },
      },
    );
    const {
      data: { user },
      error: uErr,
    } = await userClient.auth.getUser();
    if (uErr || !user) return json(401, { error: "unauthorized" }, req);
    orgIds = await getUserOrgIds(admin, user.id);
    if (orgIds.length === 0)
      return json(403, { error: "no_organization" }, req);
  }

  if (!(await checkCircuitBreaker(admin, "bitrix"))) {
    return json(
      503,
      { error: "bitrix_open", detail: "circuito do Bitrix aberto" },
      req,
    );
  }

  // service_role ignora RLS: a lista de organizacoes TEM que estar aplicada na
  // query, senao um usuario puxaria contato de outro inquilino.
  let query = admin
    .from("lusha_contacts")
    .select(SELECT)
    .or("bitrix_contact_id.not.is.null,bitrix_card_id.not.is.null")
    .order("bitrix_synced_at", { ascending: true, nullsFirst: true })
    .limit(limite);
  if (orgIds) query = query.in("organization_id", orgIds);
  if (!forcar) {
    const corte = new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString();
    query = query.or(`bitrix_synced_at.is.null,bitrix_synced_at.lt.${corte}`);
  }

  let { data: contatos, error: leituraErr } = await query;
  if (
    leituraErr &&
    /bitrix_synced_at|bitrix_stage_id/.test(leituraErr.message)
  ) {
    // Sem a migration das colunas novas ainda da para trabalhar, so sem o
    // corte por tempo: melhor sincronizar lendo um pouco mais do que nao
    // sincronizar. O erro fica no payload para nao virar falha silenciosa.
    const simples = await admin
      .from("lusha_contacts")
      .select(
        "id, bitrix_contact_id, bitrix_card_id, full_name, organization_id",
      )
      .or("bitrix_contact_id.not.is.null,bitrix_card_id.not.is.null")
      .limit(limite);
    contatos = (simples.data ?? []).map((c) => ({
      ...c,
      bitrix_stage_id: null,
      bitrix_synced_at: null,
    }));
    leituraErr = simples.error;
  }
  if (leituraErr) {
    await reportFailure(admin, "bitrix");
    return json(
      500,
      {
        error: "leitura_falhou",
        detail: leituraErr.message,
        correlation_id: correlationId,
      },
      req,
    );
  }

  const lista = (contatos ?? []) as unknown as Array<
    ContatoDoApp & {
      full_name: string | null;
      bitrix_stage_id: string | null;
      bitrix_synced_at: string | null;
    }
  >;

  if (lista.length === 0) {
    return json(
      200,
      {
        ok: true,
        correlation_id: correlationId,
        conferidos: 0,
        mudancas: 0,
        missing: 0,
        errors: 0,
      },
      req,
    );
  }

  const appAtual = new Map(
    lista.map((c) => [
      c.id,
      { stage_id: c.bitrix_stage_id, full_name: c.full_name },
    ]),
  );
  const { mudancas, sumiram, erros } = await calcularMudancas(
    lista,
    appAtual,
    lerCard,
    lerContato,
  );

  const aplicado = await aplicarMudancas(mudancas, async (id, campos) => {
    const { error } = await admin
      .from("lusha_contacts")
      .update({ ...campos, bitrix_synced_at: new Date().toISOString() })
      .eq("id", id);
    if (error) throw new Error(error.message);
  });

  // Marca como conferido tambem quem nao mudou: senao esses contatos voltam na
  // frente da fila em toda execucao e os demais nunca sao olhados.
  const semMudanca = lista
    .map((c) => c.id)
    .filter((id) => !mudancas.some((m) => m.contact_id === id));
  if (semMudanca.length > 0) {
    const { error } = await admin
      .from("lusha_contacts")
      .update({ bitrix_synced_at: new Date().toISOString() })
      .in("id", semMudanca);
    // Coluna ausente (migration ainda nao aplicada) nao e falha da sync.
    if (error && !/bitrix_synced_at/.test(error.message))
      aplicado.falhas.push(`marcar: ${error.message}`);
  }

  const falhou = aplicado.falhas.length + erros.length;
  if (falhou === 0) await reportSuccess(admin, "bitrix");
  else await reportFailure(admin, "bitrix");

  return json(
    200,
    {
      ok: falhou === 0,
      correlation_id: correlationId,
      conferidos: lista.length,
      mudancas: aplicado.estagio + aplicado.nome,
      estagio: aplicado.estagio,
      nome: aplicado.nome,
      missing: sumiram,
      errors: [...erros, ...aplicado.falhas],
    },
    req,
  );
});
