// Sincroniza a tarefa do deal com o evento no Google Calendar / Outlook.
//
// Antes disso a tarefa so virava um arquivo .ics baixado na mao: mudar a tarefa
// depois nao mexia no evento, e o evento nunca voltava. Agora o vinculo fica em
// `deal_task_calendar_links` e a decisao de quem manda em cada campo esta em
// `calendario.ts` (com teste offline).
//
// A conta usada e a mesma de `email_accounts`: o Google/Microsoft ja autorizou
// ler e escrever na agenda dessa conta quando o e-mail foi conectado.
//
// body: { action?: "push" | "pull" | "both", task_id?: string, organization_id?: string, limit?: number }
// Sem action -> "both". Sem task_id -> varre as tarefas vencidas por sincronizar.
import {
  createClient,
  type SupabaseClient,
} from "https://esm.sh/@supabase/supabase-js@2.49.4";
import { fetchComPrazo, PRAZOS_MS } from "../_shared/fetch-timeout.ts";
import { corsPara } from "../_shared/cors.ts";
import { logErro } from "../_shared/log-estruturado.ts";
import { validarCorpo } from "../_shared/contrato.ts";
import { CorpoCalendarSync } from "./schema.ts";
import { resolverOrganizacaoAtiva } from "../_shared/organizacao-ativa.ts";
import {
  corpoGoogle,
  corpoOutlook,
  decidir,
  eventoDaTarefa,
  eventoDoProvedor,
  tarefaDoEvento,
  versaoDoConteudo,
  type Evento,
  type Provedor,
  type Tarefa,
  type Vinculo,
} from "./calendario.ts";

interface Conta {
  id: string;
  organization_id: string;
  provider: Provedor;
  email: string;
  access_token: string | null;
  refresh_token: string | null;
  expires_at: string | null;
  active: boolean;
}

const GOOGLE = "https://www.googleapis.com/calendar/v3";
const GRAPH = "https://graph.microsoft.com/v1.0";

type Acao = "push" | "pull" | "both";

Deno.serve(async (req) => {
  if (req.method === "OPTIONS")
    return new Response("ok", { headers: corsPara(req) });
  try {
    const auth = req.headers.get("Authorization") ?? "";
    const token = auth.replace(/^Bearer\s+/i, "");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
    if (!token || !serviceKey) return json(req, { error: "Unauthorized" }, 401);

    // Cron chama com a service_role; o painel chama com o JWT do usuario e so
    // mexe nas tarefas da organizacao dele. Org vem sempre do que foi
    // autenticado, nunca do corpo, quando quem chama e usuario.
    const ehServico = token === serviceKey;
    const admin = createClient(Deno.env.get("SUPABASE_URL")!, serviceKey);

    const validado = await validarCorpo(req, CorpoCalendarSync, {
      escopo: "calendar-sync",
      headers: corsPara(req),
      // O cron chama sem corpo: corpo ausente continua sendo chamada valida.
      corpoVazioComoObjeto: true,
    });
    if (!validado.ok) return validado.resposta;
    const corpo = validado.dados;
    const acao = corpo.action;
    const limite = corpo.limit;

    let orgDoUsuario: string | null = null;
    if (!ehServico) {
      const userClient = createClient(
        Deno.env.get("SUPABASE_URL")!,
        Deno.env.get("SUPABASE_ANON_KEY")!,
        { global: { headers: { Authorization: `Bearer ${token}` } } },
      );
      const { data: userRes, error: cErr } = await userClient.auth.getUser();
      if (cErr || !userRes?.user)
        return json(req, { error: "Unauthorized" }, 401);
      // E015: org ativa informada no corpo, vinculo conferido pelo helper;
      // so na ausencia do parametro cai na padrao do usuario.
      const orgAtiva = await resolverOrganizacaoAtiva(
        userClient,
        userRes.user.id,
        corpo.organization_id,
      );
      if (!orgAtiva.ok) {
        return json(
          req,
          { error: orgAtiva.mensagem },
          orgAtiva.erro === "org_nao_membro" ? 403 : 400,
        );
      }
      orgDoUsuario = orgAtiva.organizationId;
    }

    if (corpo.task_id) {
      const r = await sincronizarTarefa(
        admin,
        corpo.task_id,
        acao,
        orgDoUsuario,
      );
      return json(req, { ok: true, resultados: [r] });
    }

    const contas = await contasAtivas(
      admin,
      orgDoUsuario ?? corpo.organization_id,
    );
    const resultados: unknown[] = [];
    for (const conta of contas) {
      try {
        resultados.push({
          conta: conta.email,
          ...(await sincronizarConta(admin, conta, acao, limite)),
        });
      } catch (e) {
        const mensagem = e instanceof Error ? e.message : String(e);
        logErro("calendar-sync", "conta_falhou", {
          conta: conta.email,
          motivo: mensagem,
        });
        resultados.push({ conta: conta.email, erro: mensagem });
      }
    }
    return json(req, { ok: true, contas: contas.length, resultados });
  } catch (e) {
    logErro("calendar-sync", "falhou", {
      motivo: e instanceof Error ? e.message : String(e),
    });
    return json(
      req,
      { error: e instanceof Error ? e.message : "Erro desconhecido" },
      500,
    );
  }
});

async function contasAtivas(
  admin: SupabaseClient,
  orgId?: string,
): Promise<Conta[]> {
  let q = admin
    .from("email_accounts")
    .select(
      " id, organization_id, provider, email, access_token, refresh_token, expires_at, active".replace(
        /\s/g,
        "",
      ),
    )
    .eq("active", true);
  if (orgId) q = q.eq("organization_id", orgId);
  const { data, error } = await q;
  if (error) throw new Error(error.message);
  return (data ?? []) as unknown as Conta[];
}

/** Varre as tarefas da org da conta que ainda estao abertas ou mudaram de uns dias pra ca. */
async function sincronizarConta(
  admin: SupabaseClient,
  conta: Conta,
  acao: Acao,
  limite: number,
) {
  const desde = new Date(Date.now() - 30 * 86_400_000).toISOString();
  const { data: tarefas, error } = await admin
    .from("deal_tasks")
    .select(
      "id, title, description, due_at, completed, updated_at, organization_id",
    )
    .eq("organization_id", conta.organization_id)
    .not("due_at", "is", null)
    .gte("updated_at", desde)
    .order("updated_at", { ascending: false })
    .limit(limite);
  if (error) throw new Error(error.message);

  const saida: unknown[] = [];
  for (const t of (tarefas ?? []) as Tarefa[]) {
    try {
      saida.push(await sincronizarUma(admin, conta, t, acao));
    } catch (e) {
      const mensagem = e instanceof Error ? e.message : String(e);
      await registrarErro(admin, t.id, conta.id, mensagem);
      saida.push({ tarefa: t.id, erro: mensagem });
    }
  }
  return { tarefas: saida.length, resultados: saida };
}

async function sincronizarTarefa(
  admin: SupabaseClient,
  taskId: string,
  acao: Acao,
  orgPermitida: string | null,
) {
  const { data: t, error } = await admin
    .from("deal_tasks")
    .select(
      "id, title, description, due_at, completed, updated_at, organization_id",
    )
    .eq("id", taskId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!t) throw new Error("Tarefa nao encontrada");
  const tarefa = t as Tarefa;
  // Chamada de usuario: a service_role leria qualquer tarefa, entao o escopo
  // de organizacao tem que ser conferido aqui e nao so na RLS.
  if (orgPermitida && tarefa.organization_id !== orgPermitida) {
    throw new Error("Tarefa nao encontrada");
  }
  const contas = await contasAtivas(admin, tarefa.organization_id);
  const saida: unknown[] = [];
  for (const conta of contas) {
    try {
      saida.push(await sincronizarUma(admin, conta, tarefa, acao));
    } catch (e) {
      const mensagem = e instanceof Error ? e.message : String(e);
      await registrarErro(admin, tarefa.id, conta.id, mensagem);
      saida.push({ conta: conta.email, erro: mensagem });
    }
  }
  return { tarefa: tarefa.id, contas: saida };
}

async function sincronizarUma(
  admin: SupabaseClient,
  conta: Conta,
  tarefa: Tarefa,
  acao: Acao,
) {
  if (!tarefa.due_at) return { tarefa: tarefa.id, pulado: "sem_data" };
  const tokens = await tokenValido(admin, conta);

  const { data: link } = await admin
    .from("deal_task_calendar_links")
    .select("evento_id, versao_enviada, versao_recebida, last_synced_at")
    .eq("task_id", tarefa.id)
    .eq("email_account_id", conta.id)
    .maybeSingle();

  if (!link) {
    if (acao === "pull") return { tarefa: tarefa.id, pulado: "sem_vinculo" };
    const evento = eventoDaTarefa(tarefa, "");
    const criado = await criarEvento(conta, tokens, evento);
    await admin.from("deal_task_calendar_links").insert({
      organization_id: tarefa.organization_id,
      task_id: tarefa.id,
      email_account_id: conta.id,
      evento_id: criado.id,
      versao_enviada: await versaoDoConteudo(criado),
      versao_recebida: await versaoDoConteudo(criado),
      last_synced_at: new Date().toISOString(),
    });
    return { tarefa: tarefa.id, criado: criado.id };
  }

  const vinculo = link as Vinculo;
  const noProvedor = await lerEvento(conta, tokens, vinculo.evento_id);
  if (!noProvedor) {
    // O evento sumiu da agenda para sempre; soltar o vinculo permite recriar
    // se o usuario pedir, sem ficar tentando atualizar fantasma.
    await admin
      .from("deal_task_calendar_links")
      .delete()
      .eq("task_id", tarefa.id)
      .eq("email_account_id", conta.id);
    return { tarefa: tarefa.id, pulado: "evento_someu" };
  }

  const decisao = await decidir(tarefa, noProvedor, vinculo);

  if (decisao.motivo === "evento_apagado_no_provedor") {
    await admin
      .from("deal_task_calendar_links")
      .delete()
      .eq("task_id", tarefa.id)
      .eq("email_account_id", conta.id);
    return { tarefa: tarefa.id, pulado: "evento_apagado" };
  }

  if (decisao.aceitar) {
    await admin
      .from("deal_tasks")
      .update(tarefaDoEvento(noProvedor, tarefa))
      .eq("id", tarefa.id);
    await admin
      .from("deal_task_calendar_links")
      .update({
        versao_enviada: await versaoDoConteudo(noProvedor),
        versao_recebida: await versaoDoConteudo(noProvedor),
        last_synced_at: new Date().toISOString(),
        last_error: null,
      })
      .eq("task_id", tarefa.id)
      .eq("email_account_id", conta.id);
    return {
      tarefa: tarefa.id,
      aceitou: noProvedor.id,
      motivo: decisao.motivo,
    };
  }

  if (decisao.empurrar) {
    const desejado = eventoDaTarefa(tarefa, vinculo.evento_id);
    const resultado = await atualizarEvento(conta, tokens, desejado);
    await admin
      .from("deal_task_calendar_links")
      .update({
        versao_enviada: await versaoDoConteudo(resultado),
        versao_recebida: await versaoDoConteudo(resultado),
        last_synced_at: new Date().toISOString(),
        last_error: null,
      })
      .eq("task_id", tarefa.id)
      .eq("email_account_id", conta.id);
    return {
      tarefa: tarefa.id,
      empurrou: resultado.id,
      motivo: decisao.motivo,
    };
  }

  return { tarefa: tarefa.id, pulado: decisao.motivo };
}

async function registrarErro(
  admin: SupabaseClient,
  taskId: string,
  contaId: string,
  mensagem: string,
) {
  await admin
    .from("deal_task_calendar_links")
    .update({ last_error: mensagem.slice(0, 500) })
    .eq("task_id", taskId)
    .eq("email_account_id", contaId);
}

async function tokenValido(
  admin: SupabaseClient,
  conta: Conta,
): Promise<string> {
  const expira = conta.expires_at ? new Date(conta.expires_at).getTime() : 0;
  if (expira > Date.now() + 30_000 && conta.access_token)
    return conta.access_token;
  if (!conta.refresh_token)
    throw new Error("Conta sem refresh token; reconecte");

  const google = conta.provider === "gmail";
  const tokenUrl = google
    ? "https://oauth2.googleapis.com/token"
    : "https://login.microsoftonline.com/common/oauth2/v2.0/token";
  const clientId =
    Deno.env.get(google ? "GOOGLE_OAUTH_CLIENT_ID" : "MS_OAUTH_CLIENT_ID") ??
    "";
  const secret =
    Deno.env.get(
      google ? "GOOGLE_OAUTH_CLIENT_SECRET" : "MS_OAUTH_CLIENT_SECRET",
    ) ?? "";
  if (!clientId || !secret)
    throw new Error(`OAuth nao configurado para ${conta.provider}`);

  const r = await fetchComPrazo(
    tokenUrl,
    {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: secret,
        refresh_token: conta.refresh_token,
        grant_type: "refresh_token",
      }),
    },
    { prazoMs: PRAZOS_MS.oauth },
  );
  const tokens = await r.json();
  if (!r.ok || !tokens?.access_token) {
    throw new Error(
      `Renovacao de token falhou (${tokens?.error ?? r.status}); reconecte a conta`,
    );
  }
  const expiraEm = new Date(
    Date.now() + (Number(tokens.expires_in ?? 3600) - 60) * 1000,
  ).toISOString();
  await admin
    .from("email_accounts")
    .update({
      access_token: tokens.access_token,
      expires_at: expiraEm,
      refresh_token: tokens.refresh_token ?? conta.refresh_token,
    })
    .eq("id", conta.id);
  return tokens.access_token as string;
}

function cabecalhos(token: string) {
  return {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  };
}

async function criarEvento(
  conta: Conta,
  token: string,
  evento: Evento,
): Promise<Evento> {
  const google = conta.provider === "gmail";
  const url = google
    ? `${GOOGLE}/calendars/primary/events`
    : `${GRAPH}/me/events`;
  const r = await fetchComPrazo(
    url,
    {
      method: "POST",
      headers: cabecalhos(token),
      body: JSON.stringify(google ? corpoGoogle(evento) : corpoOutlook(evento)),
    },
    { prazoMs: PRAZOS_MS.automacaoExterna },
  );
  const bruto = await r.json();
  if (!r.ok)
    throw new Error(
      `Criar evento falhou (${r.status}): ${bruto?.error?.message ?? "sem detalhe"}`,
    );
  const lido = eventoDoProvedor(bruto, conta.provider);
  if (!lido?.id) throw new Error("Provedor nao devolveu id do evento");
  return lido;
}

async function atualizarEvento(
  conta: Conta,
  token: string,
  evento: Evento,
): Promise<Evento> {
  const google = conta.provider === "gmail";
  const url = google
    ? `${GOOGLE}/calendars/primary/events/${encodeURIComponent(evento.id)}`
    : `${GRAPH}/me/events/${encodeURIComponent(evento.id)}`;
  const r = await fetchComPrazo(
    url,
    {
      method: google ? "PUT" : "PATCH",
      headers: cabecalhos(token),
      body: JSON.stringify(google ? corpoGoogle(evento) : corpoOutlook(evento)),
    },
    { prazoMs: PRAZOS_MS.automacaoExterna },
  );
  const bruto = await r.json();
  if (!r.ok)
    throw new Error(
      `Atualizar evento falhou (${r.status}): ${bruto?.error?.message ?? "sem detalhe"}`,
    );
  return eventoDoProvedor(bruto, conta.provider) ?? evento;
}

async function lerEvento(
  conta: Conta,
  token: string,
  eventoId: string,
): Promise<Evento | null> {
  const google = conta.provider === "gmail";
  const url = google
    ? `${GOOGLE}/calendars/primary/events/${encodeURIComponent(eventoId)}`
    : `${GRAPH}/me/events/${encodeURIComponent(eventoId)}`;
  const r = await fetchComPrazo(
    url,
    { headers: cabecalhos(token) },
    { prazoMs: PRAZOS_MS.automacaoExterna },
  );
  if (r.status === 404 || r.status === 410) return null;
  const bruto = await r.json();
  if (!r.ok)
    throw new Error(
      `Ler evento falhou (${r.status}): ${bruto?.error?.message ?? "sem detalhe"}`,
    );
  return eventoDoProvedor(bruto, conta.provider);
}

function json(req: Request, body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsPara(req), "Content-Type": "application/json" },
  });
}
