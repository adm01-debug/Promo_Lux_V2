// Sinais sociais a partir das coletas do Instagram (gap D6: "Posts recentes,
// sentiment, engagement" na ficha da empresa).
//
// O `instagram-worker` ja grava cada item normalizado em
// `instagram_scrape_results.normalized`; o que faltava era ler isso na ficha e
// traduzir curtida/comentario em algo decisorio. Duas contas:
//   * engajamento = (curtidas + comentarios) / seguidores;
//   * sentimento por lexico PT-BR + emoji, deterministico e sem custo de IA.
// O lexico e uma ESTIMATIVA de triagem: serve para ordenar posts e achar
// reclamacao recorrente, nao para substituir leitura humana.
//
// `NormalizedInstagramItem` vive em `supabase/functions/_shared/apify-fixtures.ts`
// (Deno). O front nao importa de la, entao aqui so o subconjunto que a UI usa.

export type Sentimento = "positivo" | "neutro" | "negativo";

export type TipoMidia = "imagem" | "video" | "carrossel";

export interface PostSocial {
  id: string;
  url: string | null;
  legenda: string | null;
  curtidas: number;
  comentarios: number;
  visualizacoes: number | null;
  publicadoEm: string | null;
  imagem: string | null;
  tipo: TipoMidia;
  ehReels: boolean;
  sentimento: Sentimento;
  /** -1..1: negativo a positivo, pelo lexico. */
  scoreSentimento: number;
}

export interface PerfilSocial {
  usuario: string | null;
  nome: string | null;
  bio: string | null;
  seguidores: number | null;
  seguindo: number | null;
  publicacoes: number | null;
  verificado: boolean;
  foto: string | null;
  categoria: string | null;
  cidade: string | null;
}

export interface ResumoSocial {
  posts: number;
  curtidasMedias: number;
  comentariosMedios: number;
  /** % de (curtidas + comentarios) sobre seguidores, media dos posts. */
  engajamentoMedio: number | null;
  positivos: number;
  neutros: number;
  negativos: number;
  sentimentoPredominante: Sentimento;
  ultimoPostEm: string | null;
}

const RESERVADOS = new Set([
  "p",
  "reel",
  "reels",
  "explore",
  "stories",
  "tv",
  "accounts",
  "about",
  "developer",
]);

/**
 * Extrai o @usuario de `companies.instagram_url`, que no banco aparece das
 * formas mais variadas: `@loja`, `loja`, `instagram.com/loja`,
 * `https://www.instagram.com/loja/?hl=pt-br`. Devolve `null` quando nao ha
 * handle utilizavel (perfil de post, link de explorar, vazio).
 */
export function extrairHandleInstagram(
  valor: string | null | undefined,
): string | null {
  if (!valor) return null;
  let texto = valor.trim();
  if (!texto) return null;
  if (texto.startsWith("@")) texto = texto.slice(1);
  texto = texto.replace(/^https?:\/\//i, "").replace(/^www\./i, "");
  if (/^instagram\.com\//i.test(texto)) {
    texto = texto.replace(/^instagram\.com\//i, "");
  } else if (texto.includes("/")) {
    // URL de outro dominio: nao e perfil do Instagram.
    return null;
  }
  texto = texto.split(/[?#]/)[0];
  texto = texto.split("/")[0];
  texto = texto.trim().toLowerCase();
  if (!texto || RESERVADOS.has(texto)) return null;
  if (!/^[a-z0-9._]+$/.test(texto)) return null;
  return texto;
}

const POSITIVAS = [
  "otimo",
  "ótimo",
  "excelente",
  "parabens",
  "parabéns",
  "incrivel",
  "incrível",
  "maravilhoso",
  "perfeito",
  "top",
  "recomendo",
  "obrigado",
  "obrigada",
  "sucesso",
  "adoro",
  "amei",
  "amo",
  "lindo",
  "linda",
  "feliz",
  "orgulho",
  "qualidade",
  "melhor",
  "surpresa",
  "novidade",
  "lancamento",
  "lançamento",
  "gratidao",
  "gratidão",
  "confianca",
  "confiança",
  "eficiente",
  "rapido",
  "rápido",
];

const NEGATIVAS = [
  "pessimo",
  "péssimo",
  "pessima",
  "péssima",
  "ruim",
  "atraso",
  "atrasado",
  "problema",
  "defeito",
  "reclamacao",
  "reclamação",
  "golpe",
  "fraude",
  "decepcao",
  "decepção",
  "horrivel",
  "horrível",
  "queixa",
  "insatisfeito",
  "insatisfeita",
  "quebrado",
  "raiva",
  "vergonha",
  "cancelar",
  "caro",
  "demora",
  "nao recomendo",
  "não recomendo",
  "descaso",
  "desrespeito",
  "erro",
];

const EMOJIS_POSITIVOS = [
  "😍",
  "🥰",
  "😀",
  "😃",
  "😄",
  "👍",
  "❤",
  "🔥",
  "🎉",
  "👏",
  "💚",
  "🙌",
];
const EMOJIS_NEGATIVOS = [
  "😡",
  "😠",
  "👎",
  "😢",
  "😞",
  "🤬",
  "😤",
  "💩",
  "😒",
  "🚫",
];

function contarOcorrencias(
  texto: string,
  termos: string[],
): { total: number; achados: string[] } {
  const achados: string[] = [];
  let total = 0;
  for (const termo of termos) {
    const ocorrencias = texto.split(termo).length - 1;
    if (ocorrencias > 0) {
      total += ocorrencias;
      achados.push(termo);
    }
  }
  return { total, achados };
}

export interface ResultadoSentimento {
  sentimento: Sentimento;
  score: number;
  positivos: string[];
  negativos: string[];
}

/**
 * Sentimento aproximado de uma legenda/comentario. `score` = (positivos -
 * negativos) / total de marcadores, entao texto com 1 elogio e 1 critica fica
 * neutro em vez de escolher lado arbitrario.
 */
export function classificarSentimento(
  texto: string | null | undefined,
): ResultadoSentimento {
  if (!texto || !texto.trim()) {
    return { sentimento: "neutro", score: 0, positivos: [], negativos: [] };
  }
  const alvo = texto.toLowerCase();
  const pos = contarOcorrencias(alvo, POSITIVAS);
  const neg = contarOcorrencias(alvo, NEGATIVAS);
  const posEmoji = EMOJIS_POSITIVOS.reduce(
    (acc, e) => acc + (alvo.split(e).length - 1),
    0,
  );
  const negEmoji = EMOJIS_NEGATIVOS.reduce(
    (acc, e) => acc + (alvo.split(e).length - 1),
    0,
  );
  const totalPos = pos.total + posEmoji;
  const totalNeg = neg.total + negEmoji;
  const total = totalPos + totalNeg;
  if (total === 0) {
    return { sentimento: "neutro", score: 0, positivos: [], negativos: [] };
  }
  const score = Math.max(-1, Math.min(1, (totalPos - totalNeg) / total));
  const sentimento: Sentimento =
    score >= 0.2 ? "positivo" : score <= -0.2 ? "negativo" : "neutro";
  return { sentimento, score, positivos: pos.achados, negativos: neg.achados };
}

/** % de engajamento sobre a base de seguidores; `null` quando nao da para medir. */
export function taxaEngajamento(
  curtidas: number,
  comentarios: number,
  seguidores: number | null | undefined,
): number | null {
  if (!seguidores || seguidores <= 0) return null;
  const interacoes = Math.max(0, curtidas) + Math.max(0, comentarios);
  return Math.round((interacoes / seguidores) * 10000) / 100;
}

function numero(valor: unknown): number {
  return typeof valor === "number" && Number.isFinite(valor) ? valor : 0;
}

function numeroOuNulo(valor: unknown): number | null {
  return typeof valor === "number" && Number.isFinite(valor) ? valor : null;
}

function textoOuNulo(valor: unknown): string | null {
  return typeof valor === "string" && valor.trim().length > 0 ? valor : null;
}

function objeto(valor: unknown): Record<string, unknown> | null {
  return valor !== null && typeof valor === "object"
    ? (valor as Record<string, unknown>)
    : null;
}

/** Primeiro item `profile` da coleta, se houver. */
export function lerPerfil(itens: unknown[]): PerfilSocial | null {
  for (const item of itens) {
    const registro = objeto(item);
    if (!registro || registro.source_type !== "profile") continue;
    return {
      usuario: textoOuNulo(registro.username),
      nome: textoOuNulo(registro.fullName),
      bio: textoOuNulo(registro.bio),
      seguidores: numeroOuNulo(registro.followers),
      seguindo: numeroOuNulo(registro.following),
      publicacoes: numeroOuNulo(registro.posts),
      verificado: registro.verified === true,
      foto: textoOuNulo(registro.profilePicUrl),
      categoria: textoOuNulo(registro.businessCategory),
      cidade: textoOuNulo(registro.city),
    };
  }
  return null;
}

/**
 * Converte os itens crus do worker em posts prontos para a UI, com sentimento
 * calculado. Ignora item sem `post` (perfil, comentario solto) e ordena do mais
 * recente para o mais antigo.
 */
export function lerPosts(itens: unknown[]): PostSocial[] {
  const posts: PostSocial[] = [];
  for (const item of itens) {
    const registro = objeto(item);
    if (!registro) continue;
    const post = objeto(registro.post);
    if (!post) continue;
    const midia = objeto(registro.media);
    const legenda = textoOuNulo(post.caption);
    const sentimento = classificarSentimento(legenda);
    const tipoBruto = textoOuNulo(midia?.type);
    const curtidas = numero(post.likes);
    const comentarios = numero(post.commentsCount);
    posts.push({
      id:
        textoOuNulo(post.id) ??
        textoOuNulo(post.shortcode) ??
        `post-${posts.length}`,
      url: textoOuNulo(post.url),
      legenda,
      curtidas,
      comentarios,
      visualizacoes: numeroOuNulo(post.views),
      publicadoEm: textoOuNulo(post.timestamp),
      imagem:
        textoOuNulo(midia?.displayUrl) ?? textoOuNulo(midia?.thumbnailUrl),
      tipo:
        tipoBruto === "video" || tipoBruto === "carrossel"
          ? tipoBruto
          : "imagem",
      ehReels: post.isReel === true,
      sentimento: sentimento.sentimento,
      scoreSentimento: sentimento.score,
    });
  }
  return posts.sort((a, b) => {
    const ta = a.publicadoEm ? Date.parse(a.publicadoEm) : 0;
    const tb = b.publicadoEm ? Date.parse(b.publicadoEm) : 0;
    return tb - ta;
  });
}

export function resumirPosts(
  posts: PostSocial[],
  seguidores: number | null,
): ResumoSocial {
  const total = posts.length;
  const somaCurtidas = posts.reduce((acc, p) => acc + p.curtidas, 0);
  const somaComentarios = posts.reduce((acc, p) => acc + p.comentarios, 0);
  const taxas = posts
    .map((p) => taxaEngajamento(p.curtidas, p.comentarios, seguidores))
    .filter((t): t is number => t !== null);
  const positivos = posts.filter((p) => p.sentimento === "positivo").length;
  const negativos = posts.filter((p) => p.sentimento === "negativo").length;
  const neutros = total - positivos - negativos;
  const predominante: Sentimento =
    negativos > positivos && negativos >= neutros
      ? "negativo"
      : positivos > negativos && positivos >= neutros
        ? "positivo"
        : "neutro";
  const ultimo = posts.find((p) => p.publicadoEm)?.publicadoEm ?? null;
  return {
    posts: total,
    curtidasMedias: total > 0 ? Math.round(somaCurtidas / total) : 0,
    comentariosMedios: total > 0 ? Math.round(somaComentarios / total) : 0,
    engajamentoMedio:
      taxas.length > 0
        ? Math.round((taxas.reduce((a, b) => a + b, 0) / taxas.length) * 100) /
          100
        : null,
    positivos,
    neutros,
    negativos,
    sentimentoPredominante: predominante,
    ultimoPostEm: ultimo,
  };
}
