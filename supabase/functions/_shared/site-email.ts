// _shared/site-email.ts
// O scraper externo de mapas devolvia `email` junto do resto do resultado. O
// fallback da Places API nao devolve: a empresa chega com site e telefone, mas
// sem e-mail, e o passo de e-mail do motor falhava sempre com "sem
// destinatario". Aqui o e-mail e recuperado da unica fonte que ainda existe
// sem chave paga — o proprio site da empresa.
//
// Custo controlado: nunca mais que `maxPaginas` requests por empresa, prazo
// curto por request, e falha vira `null` (o run segue, so sem e-mail).

import { lerTextoComTeto, TETO_HTML_BYTES } from "./leitura-com-teto.ts";

export const UA_SITE = "Mozilla/5.0 (compatible; lux-site-email/1.0)";

/** Prefixos que nao servem para prospeccao — caixa que nunca responde. */
const PREFIXOS_IGNORADOS = [
  "no-reply",
  "noreply",
  "naoresponda",
  "nao-responda",
  "donotreply",
  "postmaster",
  "abuse",
  "webmaster@localhost",
];

/** Dominios/arquivos que aparecem em HTML e nunca sao e-mail da empresa. */
const DOMINIOS_IGNORADOS = [
  "sentry.io",
  "sentry-next.wixpress.com",
  "wixpress.com",
  "example.com",
  "example.org",
  "domain.com",
  "email.com",
  "seuemail.com",
  "seudominio.com",
  "teste.com",
  "sentry.wixpress.com",
];

/** Extensoes que o regex de e-mail acaba pegando por engano. */
const EXTENSOES_IGNORADAS = /\.(png|jpe?g|gif|webp|svg|ico|css|js|json|pdf|zip)$/i;

/** Prefixos comerciais, na ordem em que a prospeccao prefere. */
const PREFIXOS_PREFERIDOS = [
  "contato",
  "comercial",
  "vendas",
  "sac",
  "atendimento",
  "financeiro",
  "rh",
  "info",
];

const EMAIL_RE = /[a-z0-9._%+-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,}/gi;

function dominioDe(email: string): string {
  return email.slice(email.indexOf("@") + 1).toLowerCase();
}

/** Todos os e-mails plausiveis de um HTML, em ordem de aparição. */
export function extrairEmails(html: string): string[] {
  const vistos = new Set<string>();
  const saida: string[] = [];
  for (const bruto of html.match(EMAIL_RE) ?? []) {
    const email = bruto.toLowerCase().replace(/^[._-]+|[._-]+$/g, "");
    if (email.length > 120) continue;
    if (EXTENSOES_IGNORADAS.test(email)) continue;
    if (PREFIXOS_IGNORADOS.some((p) => email.startsWith(p))) continue;
    if (DOMINIOS_IGNORADOS.some((d) => email.endsWith("@" + d) || email.endsWith("." + d)))
      continue;
    if (vistos.has(email)) continue;
    vistos.add(email);
    saida.push(email);
  }
  return saida;
}

/** Host normalizado (sem www) para comparar com o dominio do e-mail. */
export function hostDoSite(site: string | null | undefined): string | null {
  if (!site) return null;
  const comEsquema = /^https?:\/\//i.test(site.trim()) ? site.trim() : `https://${site.trim()}`;
  try {
    return new URL(comEsquema).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return null;
  }
}

/**
 * Escolhe o melhor e-mail da lista.
 *
 * Prioridade: mesmo dominio do site (o sinal mais forte de que e da empresa),
 * depois prefixo comercial conhecido, depois ordem de aparição.
 */
export function escolherEmail(
  emails: readonly string[],
  host: string | null,
): string | null {
  if (!emails.length) return null;
  const doDominio = host
    ? emails.filter((e) => {
        const d = dominioDe(e);
        return d === host || d.endsWith("." + host);
      })
    : [];
  const pool = doDominio.length ? doDominio : [...emails];
  // A ordem de preferencia e a da lista de prefixos, nao a do HTML.
  for (const prefixo of PREFIXOS_PREFERIDOS) {
    const achado = pool.find((e) => e.startsWith(prefixo + "@"));
    if (achado) return achado;
  }
  return pool[0] ?? null;
}

/** Links de contato da propria home, sempre no mesmo host. */
export function linksDeContato(site: string, html: string, host: string): string[] {
  const alvos: string[] = [];
  const hrefRe = /href\s*=\s*["']([^"']+)["']/gi;
  let m: RegExpExecArray | null;
  while ((m = hrefRe.exec(html))) {
    const href = m[1];
    if (!/(contato|contatos|contact|fale-conosco|atendimento)/i.test(href)) continue;
    try {
      const abs = new URL(href, site);
      if (abs.hostname.toLowerCase().replace(/^www\./, "") !== host) continue;
      if (!/^https?:$/.test(abs.protocol)) continue;
      const url = abs.toString();
      if (!alvos.includes(url)) alvos.push(url);
    } catch {
      // href relativo quebrado: ignora
    }
  }
  return alvos;
}

async function baixarHtml(url: string, timeoutMs: number): Promise<string | null> {
  try {
    const res = await fetch(url, {
      redirect: "follow",
      headers: { "User-Agent": UA_SITE, Accept: "text/html,*/*" },
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) return null;
    const tipo = res.headers.get("content-type") ?? "";
    if (tipo && !/text\/html|text\/plain|application\/xhtml/i.test(tipo)) return null;
    const { texto, falhou } = await lerTextoComTeto(res, TETO_HTML_BYTES);
    // Pagina pela metade pode cortar o e-mail (".com.br" vira ".com").
    if (falhou) return null;
    // Site gigante nao ajuda: o e-mail esta no topo/rodape.
    return texto.slice(0, 200_000);
  } catch {
    return null;
  }
}

export interface OpcoesEmailDoSite {
  timeoutMs?: number;
  maxPaginas?: number;
}

/**
 * E-mail de contato de uma empresa a partir do site dela.
 *
 * Baixa a home; se ela nao trouxer e-mail, segue os links de contato da
 * propria home e, na falta deles, tenta `/contato` e `/contact`.
 * Devolve `null` quando nao ha site, o site nao responde ou nao publica e-mail.
 */
export async function emailDoSite(
  site: string | null | undefined,
  opcoes: OpcoesEmailDoSite = {},
): Promise<string | null> {
  const host = hostDoSite(site);
  if (!host) return null;
  const timeoutMs = opcoes.timeoutMs ?? 6_000;
  const maxPaginas = opcoes.maxPaginas ?? 3;
  const base = /^https?:\/\//i.test(site!.trim()) ? site!.trim() : `https://${site!.trim()}`;

  const home = await baixarHtml(base, timeoutMs);
  if (!home) return null;

  const achados = extrairEmails(home);
  const daHome = escolherEmail(achados, host);
  if (daHome) return daHome;

  const candidatos = linksDeContato(base, home, host);
  if (!candidatos.length) {
    candidatos.push(new URL("/contato", base).toString(), new URL("/contact", base).toString());
  }

  for (const url of candidatos.slice(0, Math.max(0, maxPaginas - 1))) {
    const html = await baixarHtml(url, timeoutMs);
    if (!html) continue;
    const email = escolherEmail(extrairEmails(html), host);
    if (email) return email;
  }
  return null;
}

/**
 * Preenche o e-mail de varias empresas em paralelo limitado.
 *
 * `atualizar` recebe (id, email) e devolve `true` quando gravou. Empresas sem
 * site ou sem e-mail publicado ficam de fora, sem erro.
 */
export async function preencherEmailsPorSite(
  empresas: readonly { id: string; website: string | null }[],
  atualizar: (id: string, email: string) => Promise<boolean>,
  opcoes: OpcoesEmailDoSite & { concorrencia?: number; limite?: number } = {},
): Promise<{ tentadas: number; preenchidas: number }> {
  const concorrencia = Math.max(1, opcoes.concorrencia ?? 4);
  const alvo = empresas
    .filter((e) => !!hostDoSite(e.website))
    .slice(0, Math.max(0, opcoes.limite ?? 20));

  let preenchidas = 0;
  let cursor = 0;
  const trabalhadores = Array.from({ length: Math.min(concorrencia, alvo.length) }, async () => {
    while (cursor < alvo.length) {
      const empresa = alvo[cursor++];
      const email = await emailDoSite(empresa.website, opcoes);
      if (!email) continue;
      if (await atualizar(empresa.id, email)) preenchidas++;
    }
  });
  await Promise.all(trabalhadores);
  return { tentadas: alvo.length, preenchidas };
}