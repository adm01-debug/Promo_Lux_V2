// Classificação de notícias em sinais de intenção (gap D5).
//
// O gap D5 pedia "funding rounds, hiring, layoffs, exec changes" alimentados
// automaticamente. Antes deste módulo só `tech_adoption` (technographics-detect)
// era automático; `hiring` e `funding` dependiam de alguém digitar o sinal.
//
// Este arquivo concentra a parte determinística — montar as consultas, ler o
// RSS e classificar o texto — para que ela seja testável sem rede. A coleta em
// si vive em `supabase/functions/news-signals-collect`.
//
// Fonte: RSS público do Google News (sem chave de API). O feed é texto de
// terceiros: o resultado é sempre tratado como dado não confiável e só é usado
// como título/link para o sinal.

export type TipoSinalNoticia =
  "news" | "hiring" | "funding" | "layoffs" | "exec_change";

export interface ConsultaNoticia {
  tipo: TipoSinalNoticia;
  consulta: string;
}

export interface NoticiaRss {
  titulo: string;
  link: string;
  fonte: string;
  urlFonte: string | null;
  publicadoEm: string | null;
  resumo: string;
}

export interface SinalNoticia {
  tipo: TipoSinalNoticia;
  strength: "high" | "medium" | "low";
  signal: string;
  details: string | null;
  metadata: {
    url: string;
    fonte: string;
    publicado_em: string | null;
    automatico: true;
    consulta: string;
  };
}

/** Termos que, sozinhos, já indicam o tipo com força alta. */
const TERMOS_FORTES: Record<Exclude<TipoSinalNoticia, "news">, string[]> = {
  funding: [
    "rodada",
    "aporte",
    "série a",
    "série b",
    "série c",
    "seed",
    "captou",
    "captação",
    "valuation",
    "funding round",
    "raised",
  ],
  hiring: [
    "está contratando",
    "abriu vagas",
    "novas vagas",
    "contratações",
    "hiring spree",
    "job openings",
  ],
  layoffs: [
    "layoff",
    "demissões",
    "demissão em massa",
    "corte de vagas",
    "redução de quadro",
    "restructuring",
  ],
  exec_change: [
    "novo ceo",
    "novo diretor",
    "novo presidente",
    "nomeia",
    "assume como",
    "appointed",
    "steps down",
  ],
};

/** Termos de apoio: corroboram o tipo, mas não bastam sozinhos. */
const TERMOS_APOIO: Record<Exclude<TipoSinalNoticia, "news">, string[]> = {
  funding: [
    "investimento",
    "investidor",
    "investidores",
    "funding",
    "investment",
    "millions",
    "milhões",
    "r$",
  ],
  hiring: [
    "contrata",
    "contratação",
    "vaga",
    "vagas",
    "hiring",
    "recruiting",
    "equipe",
    "headcount",
  ],
  layoffs: [
    "demite",
    "demissão",
    "demissões",
    "layoff",
    "layoffs",
    "corte",
    "desligamentos",
  ],
  exec_change: [
    "ceo",
    "cfo",
    "cto",
    "coo",
    "diretor",
    "diretora",
    "presidente",
    "executivo",
    "board",
  ],
};

/** Desempate quando mais de um tipo casa no mesmo texto. */
const PRIORIDADE: Exclude<TipoSinalNoticia, "news">[] = [
  "funding",
  "layoffs",
  "exec_change",
  "hiring",
];

const ROTULOS: Record<TipoSinalNoticia, string> = {
  news: "Notícia",
  hiring: "Contratando",
  funding: "Rodada de investimento",
  layoffs: "Demissões",
  exec_change: "Mudança de executivo",
};

export function rotuloTipo(tipo: TipoSinalNoticia): string {
  return ROTULOS[tipo] ?? ROTULOS.news;
}

/** Remove acentos e normaliza caixa — os títulos chegam com as duas grafias. */
export function normalizarTexto(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Consultas enviadas ao feed. Uma por tipo, sem repetir o nome da empresa no
 * meio da expressão: o Google News já recebe o termo entre aspas.
 */
export function montarConsultas(nomeEmpresa: string): ConsultaNoticia[] {
  const nome = nomeEmpresa.trim();
  if (!nome) return [];
  return [
    {
      tipo: "funding",
      consulta: `"${nome}" (aporte OR rodada OR investimento)`,
    },
    {
      tipo: "hiring",
      consulta: `"${nome}" (vagas OR contratações OR contratando)`,
    },
    { tipo: "layoffs", consulta: `"${nome}" (demissões OR layoff)` },
    {
      tipo: "exec_change",
      consulta: `"${nome}" (CEO OR diretor OR presidente)`,
    },
    { tipo: "news", consulta: `"${nome}"` },
  ];
}

export function urlFeedGoogleNews(consulta: string): string {
  const params = new URLSearchParams({
    q: consulta,
    hl: "pt-BR",
    gl: "BR",
    ceid: "BR:pt-419",
  });
  return `https://news.google.com/rss/search?${params.toString()}`;
}

// Entidades nomeadas que aparecem em feed PT-BR. Cobre Latin-1 (o Google News
// devolve "s&eacute;rie", "milh&otilde;es") porque a decodificação anterior só
// conhecia as cinco do XML e deixava "s&eacute;" cru no título do sinal.
const ENTIDADES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  aacute: "á",
  agrave: "à",
  acirc: "â",
  atilde: "ã",
  auml: "ä",
  aring: "å",
  aelig: "æ",
  ccedil: "ç",
  eacute: "é",
  egrave: "è",
  ecirc: "ê",
  euml: "ë",
  iacute: "í",
  igrave: "ì",
  icirc: "î",
  iuml: "ï",
  ntilde: "ñ",
  oacute: "ó",
  ograve: "ò",
  ocirc: "ô",
  otilde: "õ",
  ouml: "ö",
  oslash: "ø",
  uacute: "ú",
  ugrave: "ù",
  ucirc: "û",
  uuml: "ü",
  yacute: "ý",
  yuml: "ÿ",
  Aacute: "Á",
  Agrave: "À",
  Acirc: "Â",
  Atilde: "Ã",
  Auml: "Ä",
  Ccedil: "Ç",
  Eacute: "É",
  Ecirc: "Ê",
  Iacute: "Í",
  Ntilde: "Ñ",
  Oacute: "Ó",
  Ocirc: "Ô",
  Otilde: "Õ",
  Ouml: "Ö",
  Uacute: "Ú",
  Ucirc: "Û",
  Uuml: "Ü",
  ndash: "–",
  mdash: "—",
  hellip: "…",
  laquo: "«",
  raquo: "»",
  rsquo: "’",
  lsquo: "‘",
  ldquo: "“",
  rdquo: "”",
  deg: "°",
  ordm: "º",
  ordf: "ª",
  middot: "·",
};

export function decodificarEntidades(texto: string): string {
  return texto.replace(
    /&(#x?[0-9a-fA-F]+|[a-zA-Z]+);/g,
    (original, codigo: string) => {
      if (codigo.startsWith("#x") || codigo.startsWith("#X")) {
        const n = Number.parseInt(codigo.slice(2), 16);
        return Number.isFinite(n) ? String.fromCodePoint(n) : original;
      }
      if (codigo.startsWith("#")) {
        const n = Number.parseInt(codigo.slice(1), 10);
        return Number.isFinite(n) ? String.fromCodePoint(n) : original;
      }
      return ENTIDADES[codigo] ?? ENTIDADES[codigo.toLowerCase()] ?? original;
    },
  );
}

function limparTag(texto: string): string {
  return decodificarEntidades(
    decodificarEntidades(texto.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")),
  )
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function campo(bloco: string, tag: string): string | null {
  const m = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, "i").exec(bloco);
  return m ? limparTag(m[1]) : null;
}

/** Lê o RSS do Google News. Tolerante a feed malformado: item ruim é descartado. */
export function lerRss(xml: string): NoticiaRss[] {
  const itens = xml.match(/<item[\s>][\s\S]*?<\/item>/gi) ?? [];
  const saida: NoticiaRss[] = [];
  for (const bloco of itens) {
    const titulo = campo(bloco, "title");
    const link = campo(bloco, "link");
    if (!titulo || !link) continue;
    const fonteTag = /<source([^>]*)>([\s\S]*?)<\/source>/i.exec(bloco);
    const urlFonte = fonteTag
      ? (/url="([^"]+)"/i.exec(fonteTag[1])?.[1] ?? null)
      : null;
    const pubDate = campo(bloco, "pubDate");
    const data = pubDate ? new Date(pubDate) : null;
    saida.push({
      titulo,
      link,
      fonte: fonteTag ? limparTag(fonteTag[2]) : "Google News",
      urlFonte: urlFonte ? decodificarEntidades(urlFonte) : null,
      publicadoEm:
        data && !Number.isNaN(data.getTime()) ? data.toISOString() : null,
      resumo: campo(bloco, "description") ?? "",
    });
  }
  return saida;
}

/**
 * Classifica um título/resumo. Retorna o tipo dominante e a força:
 * - `high`: dois termos casados ou um termo forte;
 * - `medium`: um termo de apoio;
 * - `low`: nada específico (vira `news`).
 */
export function classificarNoticia(
  titulo: string,
  resumo = "",
): {
  tipo: TipoSinalNoticia;
  strength: "high" | "medium" | "low";
  termos: string[];
} {
  const texto = normalizarTexto(`${titulo} ${resumo}`);
  if (!texto) return { tipo: "news", strength: "low", termos: [] };

  let melhor: { tipo: TipoSinalNoticia; pontos: number; termos: string[] } = {
    tipo: "news",
    pontos: 0,
    termos: [],
  };

  for (const tipo of PRIORIDADE) {
    const termos: string[] = [];
    let pontos = 0;
    // Os termos estão escritos com acento por legibilidade, mas `texto` já
    // passou por normalizarTexto — comparar cru nunca casaria "demissões".
    for (const termo of TERMOS_FORTES[tipo]) {
      if (texto.includes(normalizarTexto(termo))) {
        termos.push(termo);
        pontos += 2;
      }
    }
    for (const termo of TERMOS_APOIO[tipo]) {
      if (texto.includes(normalizarTexto(termo)) && !termos.includes(termo)) {
        termos.push(termo);
        pontos += 1;
      }
    }
    // `>=` mantém a prioridade declarada como critério de desempate.
    if (pontos > melhor.pontos) melhor = { tipo, pontos, termos };
  }

  if (melhor.pontos === 0) return { tipo: "news", strength: "low", termos: [] };
  return {
    tipo: melhor.tipo,
    strength: melhor.pontos >= 2 ? "high" : "medium",
    termos: melhor.termos,
  };
}

export function normalizarUrl(url: string): string {
  try {
    const u = new URL(url);
    u.hash = "";
    for (const chave of [...u.searchParams.keys()]) {
      if (/^(utm_|fbclid|gclid|ocid)/i.test(chave))
        u.searchParams.delete(chave);
    }
    return u.toString();
  } catch {
    return url.trim();
  }
}

/** Título sem fonte, acentos e pontuação — base da deduplicação. */
export function chaveTitulo(titulo: string): string {
  return normalizarTexto(titulo.replace(/\s+-\s+[^-]+$/, ""))
    .replace(/[^a-z0-9 ]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Converte um feed em sinais prontos para inserir. `janelaDias` corta notícia
 * velha: sinal de intenção perde valor rápido.
 */
export function extrairSinais(
  xml: string,
  consulta: ConsultaNoticia,
  opts: { janelaDias?: number; agora?: Date; limite?: number } = {},
): SinalNoticia[] {
  const janelaDias = opts.janelaDias ?? 30;
  const agora = opts.agora ?? new Date();
  const limite = opts.limite ?? 10;
  const corte = agora.getTime() - janelaDias * 24 * 3600 * 1000;
  const vistos = new Set<string>();
  const saida: SinalNoticia[] = [];

  for (const noticia of lerRss(xml)) {
    if (saida.length >= limite) break;
    if (noticia.publicadoEm && new Date(noticia.publicadoEm).getTime() < corte)
      continue;
    const chave = chaveTitulo(noticia.titulo);
    if (!chave || vistos.has(chave)) continue;
    vistos.add(chave);

    const classe = classificarNoticia(noticia.titulo, noticia.resumo);
    // Consulta específica (funding/hiring/...) só grava sinal do próprio tipo:
    // evita que a busca de vagas gere um sinal "news" irrelevante.
    if (consulta.tipo !== "news" && classe.tipo !== consulta.tipo) continue;

    const tipo = consulta.tipo === "news" ? classe.tipo : consulta.tipo;
    saida.push({
      tipo,
      strength: classe.strength,
      signal: noticia.titulo.replace(/\s+-\s+[^-]+$/, "").trim(),
      details: noticia.fonte
        ? `${noticia.fonte}${noticia.publicadoEm ? ` · ${noticia.publicadoEm.slice(0, 10)}` : ""}`
        : null,
      metadata: {
        url: normalizarUrl(noticia.link),
        fonte: noticia.fonte,
        publicado_em: noticia.publicadoEm,
        automatico: true,
        consulta: consulta.consulta,
      },
    });
  }

  return saida;
}
