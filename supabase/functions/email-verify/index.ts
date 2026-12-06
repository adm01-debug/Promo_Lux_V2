import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { z } from "https://esm.sh/zod@3.23.8";
import { isBlockedLookupDomain, usableMx } from "../_shared/dns-guard.ts";
import { corsPara } from "../_shared/cors.ts";
import {
  codigoSmtp,
  comandoRcpt,
  decidirComSondagens,
  ehContinuacao,
  interpretarRcpt,
  localPartAleatorio,
  PORTAS_SMTP,
  REMETENTE_SONDAGEM,
  type ResultadoSmtp,
} from "../_shared/smtp-check.ts";
import { logErro } from "../_shared/log-estruturado.ts";
import { gerarCandidatos } from "../_shared/email-permutator.ts";

// ── Domínios descartáveis mais usados (lista curada) ──────────────────────────
const DISPOSABLE_DOMAINS = new Set([
  "mailinator.com",
  "guerrillamail.com",
  "10minutemail.com",
  "tempmail.com",
  "throwam.com",
  "yopmail.com",
  "fakeinbox.com",
  "sharklasers.com",
  "guerrillamailblock.com",
  "grr.la",
  "guerrillamail.info",
  "guerrillamail.biz",
  "guerrillamail.de",
  "guerrillamail.net",
  "guerrillamail.org",
  "spam4.me",
  "trashmail.at",
  "trashmail.com",
  "trashmail.io",
  "trashmail.me",
  "trashmail.net",
  "trashmail.xyz",
  "mailnull.com",
  "spamgourmet.com",
  "spamgourmet.net",
  "spamgourmet.org",
  "dispostable.com",
  "discard.email",
  "spamgap.com",
  "getairmail.com",
  "mt2015.com",
  "mt2014.com",
  "dispostable.com",
  "mailnull.com",
  "mytrashmail.com",
  "maileater.com",
  "mail-temp.com",
  "tempr.email",
  "discard.email",
  "throwaway.email",
  "emailondeck.com",
  "tempinbox.com",
  "mailexpire.com",
  "filzmail.com",
  "throwam.com",
  "zetmail.com",
  "gufum.com",
  "moakt.com",
  "uxeo.de",
  "mailnew.com",
  "tempmail.net",
  "instantemailaddress.com",
  "tempe-mail.com",
  "emailhearing.com",
  "receiveee.com",
  "fleckens.hu",
  "drdrb.com",
  "bareed.ws",
  "cuvox.de",
  "dayrep.com",
  "einrot.com",
  "fleckens.hu",
  "gustr.com",
  "laoeq.com",
  "mailnew.com",
  "rhyta.com",
  "superrito.com",
  "teleworm.us",
  "armyspy.com",
  "cuvox.de",
  "dayrep.com",
  "einrot.com",
]);

// ── Contas de papel (role accounts) -──────────────────────────────────────────
const ROLE_ACCOUNTS = new Set([
  "admin",
  "administrator",
  "webmaster",
  "postmaster",
  "hostmaster",
  "abuse",
  "security",
  "support",
  "help",
  "helpdesk",
  "noreply",
  "no-reply",
  "donotreply",
  "do-not-reply",
  "mailer-daemon",
  "mailer_daemon",
  "daemon",
  "root",
  "info",
  "contact",
  "sales",
  "marketing",
  "billing",
  "accounting",
  "finance",
  "legal",
  "hr",
  "jobs",
  "careers",
  "press",
  "media",
  "news",
  "newsletter",
  "subscribe",
  "unsubscribe",
  "feedback",
  "bounce",
  "bounces",
  "spam",
]);

// ── Zod schema ------------------------------------------------------
const EmailVerifySchema = z
  .object({
    email: z.string().email("Endereço de email inválido").optional(),
    check_mx: z.boolean().optional().default(true),
    // Sondagem SMTP e opt-in: depende de a porta 25/587 estar liberada na saida
    // da funcao e custa ~1-3s por endereco.
    check_smtp: z.boolean().optional().default(false),
    organization_id: z.string().uuid().optional(),
    // Quando informado, o resultado e gravado no contato. Sem isso a verificacao
    // so aparece na tela e o bounce continua acontecendo no proximo disparo.
    contact_id: z.string().uuid().optional(),
    // PoC C: com `permutar: true` e sem `email`, gera candidatos a partir de
    // nome + dominio do contato e sonda um por um ate achar o entregavel.
    permutar: z.boolean().optional().default(false),
  })
  .refine(
    (b) => b.email !== undefined || (b.permutar && b.contact_id !== undefined),
    {
      message: "Informe email, ou permutar=true com contact_id",
    },
  );

function jsonResponse(req: Request, body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsPara(req), "Content-Type": "application/json" },
  });
}

interface VerifyResult {
  email: string;
  valid: boolean;
  score: number;
  issues: string[];
  checks: {
    format: boolean;
    domain_exists: boolean;
    has_mx: boolean;
    not_disposable: boolean;
    not_role_account: boolean;
    // So existe quando a sondagem SMTP rodou; undefined = nao sondado.
    not_catch_all?: boolean;
  };
  smtp?: ResultadoSmtp;
  domain_info?: {
    mx_records: string[];
    has_a_record: boolean;
  };
}

async function verifyEmail(
  email: string,
  checkMx: boolean,
  checkSmtp = false,
): Promise<VerifyResult> {
  const issues: string[] = [];
  const checks: VerifyResult["checks"] = {
    format: true,
    domain_exists: false,
    has_mx: false,
    not_disposable: false,
    not_role_account: false,
  };

  const emailParts = email.toLowerCase().split("@");
  if (emailParts.length !== 2) {
    checks.format = false;
    issues.push("Formato de email inválido");
    return { email, valid: false, score: 0, issues, checks };
  }

  const [localPart, domain] = emailParts;

  checks.not_role_account = !ROLE_ACCOUNTS.has(localPart);
  if (!checks.not_role_account) {
    issues.push(`Conta de papel detectada: ${localPart}@`);
  }

  checks.not_disposable = !DISPOSABLE_DOMAINS.has(domain);
  if (!checks.not_disposable) {
    issues.push(`Domínio descartável: ${domain}`);
  }

  // Não consultar DNS de nomes internos nem de IP literal (_shared/dns-guard.ts).
  if (isBlockedLookupDomain(domain)) {
    issues.push("Domínio interno ou reservado não permitido");
    return { email, valid: false, score: 0, issues, checks };
  }

  const domainInfo = { mx_records: [] as string[], has_a_record: false };

  if (checkMx) {
    const aRecords = await Deno.resolveDns(domain, "A").catch(() => []);
    const aaaaRecords = await Deno.resolveDns(domain, "AAAA").catch(() => []);
    domainInfo.has_a_record = aRecords.length > 0 || aaaaRecords.length > 0;
    const mxRecords = await Deno.resolveDns(domain, "MX").catch(
      () => [] as Deno.MxRecord[],
    );
    const utilizaveis = usableMx(mxRecords);
    const mxNulo = mxRecords.length > 0 && utilizaveis.length === 0;
    domainInfo.mx_records = utilizaveis.slice(0, 3);
    // Domínio existe se tem A/AAAA OU qualquer MX (inclusive o nulo).
    checks.domain_exists = domainInfo.has_a_record || mxRecords.length > 0;
    if (!checks.domain_exists) {
      issues.push(`Domínio não encontrado no DNS: ${domain}`);
    }
    if (mxNulo) {
      // RFC 7505: MX "." declara que o domínio não recebe e-mail.
      checks.has_mx = false;
      issues.push(`MX nulo (RFC 7505): ${domain} não recebe e-mail`);
    } else if (utilizaveis.length > 0 || domainInfo.has_a_record) {
      checks.has_mx = true; // MX real, ou fallback para A (RFC 5321)
    } else {
      issues.push(`Domínio sem MX nem registro A: ${domain}`);
    }
  } else {
    checks.domain_exists = true;
    checks.has_mx = true;
  }

  // Sondagem SMTP: so quando pedida, o DNS ja provou MX e o dominio passa os filtros.
  // Qualquer falha vira `indefinido` e nao mexe no resultado — servidor sem saida
  // SMTP nao pode reprovar um e-mail bom.
  let smtp: ResultadoSmtp | undefined;
  if (checkSmtp && checks.has_mx && checks.not_disposable) {
    try {
      const real = await sondarCaixa(domain, email);
      const aleatorio = await sondarCaixa(
        domain,
        `${localPartAleatorio()}@${domain}`,
      );
      smtp = decidirComSondagens(real, aleatorio);
      if (smtp === "inexistente")
        issues.push("Servidor recusou o destinatario (caixa inexistente)");
      if (smtp === "catch_all")
        issues.push(`Dominio aceita qualquer endereco (catch-all): ${domain}`);
      checks.not_catch_all = smtp !== "catch_all";
    } catch {
      smtp = "indefinido";
    }
  }

  let score = 0;
  if (checks.format) score += 20;
  if (checks.domain_exists) score += 20;
  if (checks.has_mx) score += 25;
  if (checks.not_disposable) score += 20;
  if (checks.not_role_account) score += 15;

  return {
    email,
    // Sem destino de entrega (MX nulo, ou nem MX nem A) o e-mail não é válido.
    // Caixa recusada pelo proprio servidor derruba o resultado; catch-all nao,
    // porque a prova de entregabilidade simplesmente nao existe nesse caso.
    valid:
      score >= 60 && checks.format && checks.has_mx && smtp !== "inexistente",
    score,
    issues,
    checks,
    ...(checkMx ? { domain_info: domainInfo } : {}),
    ...(smtp ? { smtp } : {}),
  };
}

/**
 * Sondagem SMTP real: conecta no servidor de destino e pergunta se a caixa existe.
 * Tenta as portas de `PORTAS_SMTP` em ordem e devolve o primeiro resultado conclusivo.
 * Nao envia mensagem: para no RCPT TO e encerra com RSET/QUIT.
 */
async function sondarCaixa(
  domain: string,
  endereco: string,
): Promise<ResultadoSmtp> {
  const mx = await Deno.resolveDns(domain, "MX").catch(
    () => [] as Deno.MxRecord[],
  );
  const servidores = usableMx(mx).map((exchange) =>
    exchange.replace(/\.$/, ""),
  );
  if (servidores.length === 0) return "indefinido";

  for (const servidor of servidores) {
    for (const porta of PORTAS_SMTP) {
      let conn: Deno.Conn | undefined;
      try {
        conn = await Deno.connect({ hostname: servidor, port: porta });
        // A conexao inteira tem prazo; servidor lento nunca segura a resposta.
        const r = await converseSmtp(conn, endereco);
        if (r !== "indefinido") return r;
      } catch {
        // porta bloqueada ou servidor fora: tenta a proxima
      } finally {
        try {
          conn?.close();
        } catch {
          // ja fechado
        }
      }
    }
  }
  return "indefinido";
}

const PRAZO_SMTP_MS = 5_000;

/** Executa o minimo do protocolo ate o RCPT TO e devolve a interpretacao. */
async function converseSmtp(
  conn: Deno.Conn,
  endereco: string,
): Promise<ResultadoSmtp> {
  const encoder = new TextEncoder();
  const decoder = new TextDecoder();
  const buffer = new Uint8Array(4_096);

  const ler = async (): Promise<string> => {
    let texto = "";
    // Resposta multipart termina na linha "NNN " (sem hifen).
    while (true) {
      const n = await conn.read(buffer);
      if (n === null) break;
      texto += decoder.decode(buffer.subarray(0, n));
      const linhas = texto.split("\r\n").filter(Boolean);
      if (
        linhas.length > 0 &&
        !ehContinuacao(linhas[linhas.length - 1]) &&
        texto.endsWith("\r\n")
      ) {
        break;
      }
    }
    return texto;
  };

  const enviar = async (cmd: string) => {
    await conn.write(encoder.encode(cmd));
  };

  return await Promise.race([
    (async (): Promise<ResultadoSmtp> => {
      if (codigoSmtp(await ler()) !== 220) return "indefinido";
      await enviar(`EHLO ${REMETENTE_SONDAGEM.split("@")[1]}\r\n`);
      let resposta = await ler();
      if (codigoSmtp(resposta) !== 250) {
        await enviar(`HELO ${REMETENTE_SONDAGEM.split("@")[1]}\r\n`);
        resposta = await ler();
        if (codigoSmtp(resposta) !== 250) return "indefinido";
      }
      await enviar(`MAIL FROM:<${REMETENTE_SONDAGEM}>\r\n`);
      if (codigoSmtp(await ler()) !== 250) return "indefinido";
      await enviar(comandoRcpt(endereco));
      const rcpt = interpretarRcpt(codigoSmtp(await ler()));
      await enviar("RSET\r\n").catch(() => {});
      await enviar("QUIT\r\n").catch(() => {});
      return rcpt;
    })(),
    new Promise<ResultadoSmtp>((resolve) =>
      setTimeout(() => resolve("indefinido"), PRAZO_SMTP_MS),
    ),
  ]);
}

/**
 * PoC C: gera os candidatos a partir do nome + dominio do contato e sonda um a
 * um, na ordem de probabilidade, parando no primeiro entregavel.
 *
 * Grava no contato SO o candidato que a sondagem SMTP confirmou. Endereco
 * inventado que "passou no MX" nao entra: por isso candidato sem confirmacao
 * SMTP nao vira email do contato.
 */
async function permutarParaContato(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  client: any,
  contactId: string,
  opts: { checkMx: boolean; checkSmtp: boolean },
): Promise<Record<string, unknown>> {
  const { data: contato, error } = await client
    .from("lusha_contacts")
    .select("id, full_name, company_email_domain")
    .eq("id", contactId)
    .maybeSingle();

  if (error) return { error: "falha_ao_ler_contato", detalhe: error.message };
  if (!contato) return { error: "contato_nao_encontrado_ou_sem_permissao" };

  const candidatos = gerarCandidatos({
    nomeCompleto: contato.full_name,
    dominio: contato.company_email_domain,
  });
  if (candidatos.length === 0) {
    return {
      candidatos: [],
      achado: null,
      motivo: "sem_nome_sobrenome_ou_dominio",
    };
  }

  const tentativas: Array<{
    email: string;
    valid: boolean;
    score: number;
    smtp?: string;
  }> = [];
  let achado: string | null = null;
  for (const candidato of candidatos) {
    const r = await verifyEmail(candidato, opts.checkMx, opts.checkSmtp);
    tentativas.push({
      email: candidato,
      valid: r.valid,
      score: r.score,
      smtp: r.smtp,
    });
    // Só aceita com prova de caixa: valid + entregavel pela sondagem SMTP.
    if (r.valid && r.smtp === "entregavel") {
      achado = candidato;
      break;
    }
  }

  if (achado) {
    const gravacao = await client
      .from("lusha_contacts")
      .update({
        email: achado,
        email_source: "permutacao",
        email_validation_status: "valido",
        email_validated_at: new Date().toISOString(),
      })
      .eq("id", contactId)
      .select("id");
    if (gravacao.error) {
      logErro("email-verify", "permutacao_gravacao_falhou", {
        contact_id: contactId,
        motivo: gravacao.error.message,
      });
      return {
        candidatos: tentativas,
        achado,
        gravado: false,
        motivo: gravacao.error.message,
      };
    }
  }

  return { candidatos: tentativas, achado, gravado: achado !== null };
}

/**
 * Grava o veredito em lusha_contacts. Usa o cliente do proprio usuario para a
 * RLS decidir se ele pode escrever naquele contato: um membro de outra
 * organizacao recebe nao_visivel em vez de sobrescrever o contato alheio.
 */
async function gravarNoContato(
  // Tabela sem tipo de proposito: as colunas email_validation_status/_at entram
  // pelo deploy da migration e o Database type gerado ainda nao as conhece.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  client: { from: (table: string) => any },
  contactId: string,
  r: VerifyResult,
): Promise<{ ok: boolean; motivo?: string }> {
  const status =
    r.smtp === "inexistente" ? "inexistente" : r.valid ? "valido" : "invalido";
  const { data, error } = await client
    .from("lusha_contacts")
    .update({
      email_validation_status: status,
      email_validated_at: new Date().toISOString(),
    })
    .eq("id", contactId)
    .select("id");
  if (error) {
    logErro("email-verify", "gravacao_falhou", {
      contact_id: contactId,
      motivo: error.message,
    });
    return { ok: false, motivo: error.message };
  }
  if (!data || data.length === 0) {
    // RLS barrou: nao e erro do chamador, mas ele precisa saber que nada gravou.
    return { ok: false, motivo: "nao_visivel" };
  }
  return { ok: true };
}

serve(async (req) => {
  if (req.method === "OPTIONS")
    return new Response(null, { headers: corsPara(req) });
  if (req.method !== "POST")
    return jsonResponse(req, { error: "Use POST." }, 405);

  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer "))
    return jsonResponse(req, { error: "Unauthorized" }, 401);

  const anonClient = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_ANON_KEY")!,
    { global: { headers: { Authorization: authHeader } } },
  );
  const {
    data: { user },
    error: err,
  } = await anonClient.auth.getUser();
  if (err || !user) return jsonResponse(req, { error: "Unauthorized" }, 401);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return jsonResponse(req, { error: "Body JSON inválido" }, 400);
  }

  const p = EmailVerifySchema.safeParse(body);
  if (!p.success)
    return jsonResponse(
      req,
      { error: "Input inválido", details: p.error.flatten().fieldErrors },
      400,
    );

  try {
    if (p.data.permutar && !p.data.email) {
      const achado = await permutarParaContato(anonClient, p.data.contact_id!, {
        checkMx: p.data.check_mx,
        checkSmtp: p.data.check_smtp,
      });
      return jsonResponse(req, achado, 200);
    }

    const resultado = await verifyEmail(
      p.data.email!,
      p.data.check_mx,
      p.data.check_smtp,
    );

    // Persistencia do PoC A (docs/pesquisa-oss-linkedin-enrichment.md par. 9):
    // o veredito precisa sobreviver a sessao, senao a proxima campanha manda
    // de novo para o endereco que o servidor ja recusou.
    if (p.data.contact_id) {
      const gravacao = await gravarNoContato(
        anonClient,
        p.data.contact_id,
        resultado,
      );
      return jsonResponse(req, { ...resultado, gravacao }, 200);
    }
    return jsonResponse(req, resultado, 200);
  } catch (err) {
    logErro("email-verify", "erro_interno", {
      motivo: err instanceof Error ? err.message : String(err),
    });
    return jsonResponse(req, { error: "Erro interno" }, 500);
  }
});
