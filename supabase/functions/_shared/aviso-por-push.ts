// Disparo de Web Push de dentro de outra edge function (A-078).
//
// A tela de Monitoramento oferece o canal "Notificação Push" e grava
// `automation_alerts.delivery_method = 'push'`. O motor de workflows tratava
// esse valor como "canal sem transporte" e seguia: ninguem recebia nada, nem
// push nem aviso no sino. O transporte ja existia (`push-send`, com chaves
// VAPID e `push_subscriptions`); faltava chamar.
//
// A chamada e server-to-server com a credencial de cron (`isCronAuthorized` do
// lado de la). A credencial sai do ambiente e nunca aparece em log nem na
// resposta devolvida a quem chamou.

import { fetchComPrazo, PRAZOS_MS } from "./fetch-timeout.ts";

export interface ResultadoDoPush {
  entregue: boolean;
  /** Quantas assinaturas receberam; 0 quando o usuario nao tem navegador inscrito. */
  entregues: number;
  /** Vazio quando deu certo. */
  motivo: string;
}

/**
 * Entrega um aviso por Web Push para um usuario da organizacao.
 *
 * Nunca lanca: devolve `entregue: false` com o motivo, para quem chamou poder
 * cair no aviso do sino.
 */
export async function avisarPorWebPush(args: {
  organizationId: string;
  userId: string;
  titulo: string;
  corpo: string;
  url?: string;
  tag?: string;
}): Promise<ResultadoDoPush> {
  const base = Deno.env.get("SUPABASE_URL") ?? "";
  const credencial =
    Deno.env.get("CRON_SERVICE_KEY") ?? Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  if (!base || !credencial) {
    return { entregue: false, entregues: 0, motivo: "push-send sem URL ou credencial no ambiente" };
  }

  try {
    const res = await fetchComPrazo(
      `${base}/functions/v1/push-send`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${credencial}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          organization_id: args.organizationId,
          user_ids: [args.userId],
          title: args.titulo,
          body: args.corpo,
          url: args.url ?? "/",
          tag: args.tag ?? "lux-ia",
        }),
      },
      { prazoMs: PRAZOS_MS.avisoInterno },
    );
    const resposta = (await res.json().catch(() => ({}))) as {
      entregues?: number;
      error?: string;
    };
    if (!res.ok) {
      return {
        entregue: false,
        entregues: 0,
        motivo: `push-send [${res.status}]: ${resposta.error ?? "sem detalhe"}`,
      };
    }
    const entregues = resposta.entregues ?? 0;
    return entregues > 0
      ? { entregue: true, entregues, motivo: "" }
      : { entregue: false, entregues: 0, motivo: "nenhum navegador inscrito para este usuario" };
  } catch (err) {
    return { entregue: false, entregues: 0, motivo: (err as Error).message };
  }
}
