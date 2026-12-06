// _shared/web-scrape/discover.ts
// G3 da AUDITORIA_FIRECRAWL.md: descobrir as paginas que importam dentro de um
// site (/contato, /equipe, /carreiras...) em vez de tentar o site inteiro.
//
// Por que nao BFS cego: raspar o site todo de uma PME custa centenas de
// requests por uma informacao que cabe em 3 paginas. Aqui so entram os links
// que a propria home aponta, sempre presos ao MESMO dominio, nunca o que o
// robots.txt proibe, e no maximo `limite` paginas — o custo e previsivel.
//
// Tudo aqui e funcao pura (recebe a home ja baixada): o teste roda offline.

import { extractContent } from "./html-to-markdown.ts";
import { isAllowed, type RobotsPolicy } from "./robots.ts";

/** Paginas que costumam carregar o dado de enriquecimento de empresa. */
export const GRUPOS: Readonly<Record<string, RegExp>> = Object.freeze({
  contato:
    /(\/contato|\/contatos|\/contact|\/fale-conosco|\/atendimento)(\/|$|\?)/i,
  equipe:
    /(\/equipe|\/time|\/sobre|\/quem-somos|\/empresa|\/about|\/team|\/company)([-]|$|\?)/i,
  carreiras:
    /(\/carreiras|\/trabalhe-conosco|\/vagas|\/careers|\/jobs|\/join-us)(\/|$|\?)/i,
  produtos:
    /(\/produtos|\/solucoes|\/servicos|\/products|\/services|\/solutions)(\/|$|\?)/i,
});

export interface PaginaDescoberta {
  url: string;
  grupo: string;
  texto: string;
}

export interface ResultadoDescoberta {
  paginas: PaginaDescoberta[];
  /** Links internos que nao entraram em nenhum grupo (para diagnostico). */
  ignorados: number;
  /** Links cortados pelo limite. */
  excedentes: number;
}

function semBarraFinal(u: URL): string {
  return u.toString().replace(/\/$/, "");
}

/**
 * Escolhe quais paginas do site valem busca.
 *
 * Regras, em ordem:
 *  1. so o MESMO host (subdominio trocado = outro site, nao e o da empresa);
 *  2. fora ancora, javascript:, mailto: e arquivo binario;
 *  3. fora o que o robots.txt proibe;
 *  4. uma URL por grupo (a primeira que aparece vence — a home costuma listar
 *     a pagina principal do assunto antes das secundarias).
 */
export function descobrirPaginas(
  homeUrl: string,
  html: string,
  robots: RobotsPolicy | null,
  limite = 4,
): ResultadoDescoberta {
  const base = new URL(homeUrl);
  const host = base.hostname.replace(/^www\./i, "").toLowerCase();

  const { links } = extractContent(html, homeUrl);
  const vistos = new Set<string>();
  const escolhidas: PaginaDescoberta[] = [];
  const gruposUsados = new Set<string>();
  let ignorados = 0;
  let excedentes = 0;

  for (const l of links) {
    let u: URL;
    try {
      u = new URL(l.href);
    } catch {
      continue;
    }
    if (u.protocol !== "http:" && u.protocol !== "https:") continue;
    if (u.hostname.replace(/^www\./i, "").toLowerCase() !== host) continue;
    if (
      /\.(pdf|jpe?g|png|gif|svg|webp|zip|rar|mp4|mp3|docx?|xlsx?|pptx?)$/i.test(
        u.pathname,
      )
    )
      continue;

    const chave = semBarraFinal(u);
    // A propria home nao e descoberta: ja foi baixada.
    if (chave === semBarraFinal(base)) continue;
    if (vistos.has(chave)) continue;
    vistos.add(chave);

    if (robots && !isAllowed(robots, u.pathname)) {
      ignorados++;
      continue;
    }

    const grupo = Object.keys(GRUPOS).find((g) =>
      GRUPOS[g].test(u.pathname + u.search),
    );
    if (!grupo || gruposUsados.has(grupo)) {
      ignorados++;
      continue;
    }

    if (escolhidas.length >= limite) {
      excedentes++;
      continue;
    }

    gruposUsados.add(grupo);
    escolhidas.push({ url: chave, grupo, texto: l.text.slice(0, 120) });
  }

  return { paginas: escolhidas, ignorados, excedentes };
}

export const UA_SCRAPER = "lux-web-scraper";

/** Baixa o robots.txt do host. Falha = politica desconhecida (null), nunca "proibido tudo". */
export async function baixarRobots(
  origem: string,
  fetchFn: typeof fetch = fetch,
): Promise<RobotsPolicy | null> {
  try {
    const alvo = new URL("/robots.txt", origem).toString();
    const res = await fetchFn(alvo, {
      headers: { "User-Agent": UA_SCRAPER },
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) return null;
    const { parseRobotsTxt } = await import("./robots.ts");
    return parseRobotsTxt(await res.text(), UA_SCRAPER);
  } catch {
    // Sem robots.txt acessivel nao da para presumir proibicao: o SSRF guard e
    // o limite de paginas ja contem o risco.
    return null;
  }
}
