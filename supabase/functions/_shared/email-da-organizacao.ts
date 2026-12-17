// Envio de e-mail pela conta conectada da organizacao (A-078).
//
// Este transporte nasceu dentro de `send-scheduled-reports` e so o relatorio
// agendado sabia enviar e-mail. Resultado: quem escolhia "e-mail" no aviso de
// automacao concluida (`automation_alerts.delivery_method = 'email'`) nao
// recebia nada -- a function so registrava um log e seguia.
//
// Aqui ficam as tres pecas que qualquer function precisa para enviar pela
// conta do cliente: achar a conta ativa da organizacao, renovar o token OAuth
// quando vencido e montar/postar o MIME no Gmail ou no Microsoft Graph.
//
// Segredo nenhum sai daqui: o token fica no banco (`email_accounts`) e nas
// chamadas ao provedor; nada vai para log nem para resposta.

import { fetchComPrazo, PRAZOS_MS } from "./fetch-timeout.ts";

export interface ContaDeEmail {
  id: string;
  user_id: string;
  provider: string;
  email: string;
  display_name: string | null;
  access_token: string | null;
  refresh_token: string | null;
  expires_at: string | null;
  organization_id: string | null;
  reconnect_required: boolean;
}

export const COLUNAS_DA_CONTA =
  "id,user_id,provider,email,display_name,access_token,refresh_token,expires_at,organization_id,reconnect_required";

/** Cliente minimo: so o que este modulo usa de `supabase-js`. */
export interface ClienteDeEmail {
  from(tabela: string): {
    select(cols: string): {
      eq(coluna: string, valor: unknown): {
        eq(coluna: string, valor: unknown): {
          order(coluna: string, opcoes: { ascending: boolean }): {
            limit(n: number): Promise<{ data: unknown[] | null; error: unknown }>;
          };
        };
      };
    };
    update(valores: Record<string, unknown>): {
      eq(coluna: string, valor: unknown): Promise<{ error: unknown }>;
    };
  };
}

/**
 * A conta de envio mais antiga da organizacao que nao pede reconexao.
 * `null` quando a organizacao nao conectou nenhuma.
 */
export async function contaDeEnvioDaOrganizacao(
  admin: ClienteDeEmail,
  organizationId: string,
): Promise<ContaDeEmail | null> {
  const { data } = await admin
    .from("email_accounts")
    .select(COLUNAS_DA_CONTA)
    .eq("reconnect_required", false)
    .eq("organization_id", organizationId)
    .order("created_at", { ascending: true })
    .limit(1);
  return ((data ?? [])[0] as ContaDeEmail | undefined) ?? null;
}

export function codificarBase64Url(entrada: string): string {
  const bytes = new TextEncoder().encode(entrada);
  let bin = "";
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function codificarAssuntoMime(s: string): string {
  // RFC 2047: assunto sempre em UTF-8 base64, evita quebra de acento.
  return `=?UTF-8?B?${btoa(String.fromCharCode(...new TextEncoder().encode(s)))}?=`;
}

/** Renova o token quando falta menos de 30s de validade. */
export async function garantirTokenValido(
  admin: ClienteDeEmail,
  conta: ContaDeEmail,
): Promise<ContaDeEmail> {
  const vence = conta.expires_at ? new Date(conta.expires_at).getTime() : 0;
  if (vence > Date.now() + 30_000 && conta.access_token) return conta;
  if (!conta.refresh_token) throw new Error("Sem refresh token; reconexao necessaria");

  let tokenUrl: string, clientId: string, secret: string;
  if (conta.provider === "gmail") {
    tokenUrl = "https://oauth2.googleapis.com/token";
    clientId = Deno.env.get("GOOGLE_OAUTH_CLIENT_ID") ?? "";
    secret = Deno.env.get("GOOGLE_OAUTH_CLIENT_SECRET") ?? "";
  } else {
    tokenUrl = "https://login.microsoftonline.com/common/oauth2/v2.0/token";
    clientId = Deno.env.get("MS_OAUTH_CLIENT_ID") ?? "";
    secret = Deno.env.get("MS_OAUTH_CLIENT_SECRET") ?? "";
  }
  if (!clientId || !secret) throw new Error(`OAuth nao configurado para ${conta.provider}`);

  const r = await fetchComPrazo(tokenUrl, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: clientId,
      client_secret: secret,
      refresh_token: conta.refresh_token,
      grant_type: "refresh_token",
    }),
  }, { prazoMs: PRAZOS_MS.oauth });
  const tokens = await r.json();
  if (!r.ok) {
    const code = typeof tokens?.error === "string" ? tokens.error : "unknown_error";
    throw new Error(`Refresh falhou: ${code}`);
  }
  const novoVencimento = new Date(Date.now() + (tokens.expires_in - 60) * 1000).toISOString();
  await admin.from("email_accounts").update({
    access_token: tokens.access_token,
    expires_at: novoVencimento,
    refresh_token: tokens.refresh_token ?? conta.refresh_token,
  }).eq("id", conta.id);
  return { ...conta, access_token: tokens.access_token, expires_at: novoVencimento };
}

export function montarMime(
  conta: ContaDeEmail,
  para: string,
  assunto: string,
  texto: string,
  html: string,
  fronteira = "lux-report-boundary",
): string {
  const nome = conta.display_name || conta.email;
  const dominio = conta.email.split("@")[1] || "lux.ai";
  const rfc822 = `<${crypto.randomUUID()}@${dominio}>`;
  return [
    `From: ${nome} <${conta.email}>`,
    `To: ${para}`,
    `Subject: ${codificarAssuntoMime(assunto)}`,
    `Message-ID: ${rfc822}`,
    `MIME-Version: 1.0`,
    `Content-Type: multipart/alternative; boundary="${fronteira}"`,
    ``,
    `--${fronteira}`,
    `Content-Type: text/plain; charset="UTF-8"`,
    `Content-Transfer-Encoding: 8bit`,
    ``,
    texto,
    `--${fronteira}`,
    `Content-Type: text/html; charset="UTF-8"`,
    `Content-Transfer-Encoding: 8bit`,
    ``,
    html,
    `--${fronteira}--`,
    ``,
  ].join("\r\n");
}

/** Posta o e-mail no provedor da conta. Lanca com o status e o motivo. */
export async function enviarEmail(
  conta: ContaDeEmail,
  para: string,
  assunto: string,
  texto: string,
  html: string,
): Promise<void> {
  const mime = montarMime(conta, para, assunto, texto, html);

  if (conta.provider === "gmail") {
    const res = await fetchComPrazo("https://gmail.googleapis.com/gmail/v1/users/me/messages/send", {
      method: "POST",
      headers: { Authorization: `Bearer ${conta.access_token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ raw: codificarBase64Url(mime) }),
    }, { prazoMs: PRAZOS_MS.envioEmail });
    if (!res.ok) {
      const body = await res.text();
      throw new Error(`Gmail send [${res.status}]: ${body.slice(0, 300)}`);
    }
    return;
  }

  // Outlook / Microsoft Graph: usa o endpoint sendMail com o MIME cru.
  const res = await fetchComPrazo("https://graph.microsoft.com/v1.0/me/sendMail", {
    method: "POST",
    headers: { Authorization: `Bearer ${conta.access_token}`, "Content-Type": "text/plain" },
    body: mime,
  }, { prazoMs: PRAZOS_MS.envioEmail });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Outlook send [${res.status}]: ${body.slice(0, 300)}`);
  }
}
