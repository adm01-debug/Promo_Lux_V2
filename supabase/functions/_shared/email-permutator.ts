// Gerador de candidatos de e-mail corporativo (PoC C de
// docs/pesquisa-oss-linkedin-enrichment.md secao 9).
//
// Só faz sentido quando ja temos nome, sobrenome e o dominio da empresa e as
// camadas anteriores (LeadContact, PDL) falharam. Aqui NADA e enviado nem
// consultado: a funcao produz a lista ordenada por probabilidade, e quem for
// gerar e-mail chama `email-verify` em cada candidato. Por isso este modulo e
// puro — sem rede, testavel offline e sem risco de sondar caixa de terceiro so
// por engano.

/** Ordem: padroes mais comuns em empresa brasileira primeiro. */
const PADROES_PT = [
  "{nome}.{sobrenome}",
  "{nome}{sobrenome}",
  "{nome}_{sobrenome}",
  "{n}.{sobrenome}",
  "{nome}",
  "{sobrenome}.{nome}",
  "{nome}-{sobrenome}",
  "{sobrenome}{nome}",
] as const;

/** Ordem: padroes mais comuns em empresa internacional. */
const PADROES_EN = [
  "{nome}.{sobrenome}",
  "{n}{sobrenome}",
  "{nome}{sobrenome}",
  "{nome}_{sobrenome}",
  "{nome}",
  "{sobrenome}",
  "{n}.{sobrenome}",
  "{sobrenome}.{nome}",
] as const;

export interface NomeParaPermutar {
  /** Nome completo como veio da Lusha/LinkedIn, em qualquer caixa. */
  nomeCompleto: string | null | undefined;
  /** Dominio de e-mail da empresa (`acme.com.br`). Sem ele nao ha como gerar. */
  dominio: string | null | undefined;
}

export interface Permutacao {
  nome: string;
  sobrenome: string;
  dominio: string;
}

/**
 * Remove acentos e o que nao for letra, para o endereco nao sair com "João@" nem
 * com apóstrofo (comum em nome de origem irlandesa/italiana).
 */
export function normalizarParte(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z]/g, "");
}

/** Aceita "acme.com.br", "www.acme.com.br", "@acme.com.br" ou "https://acme.com.br". */
export function normalizarDominio(bruto: string): string | null {
  const limpo = bruto
    .trim()
    .toLowerCase()
    .replace(/^[a-z]+:\/\//, "")
    .replace(/^www\./, "")
    .replace(/\/.*$/, "")
    .replace(/^@/, "");
  // Um dominio precisa de ponto e rotulo final alfabetico: sem isso "acme" vira
  // um TLD a procura e a sondagem atinge o servidor errado.
  if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(limpo)) return null;
  // Rotulo vazio ("acme..com") e ponto nas pontas nao formam dominio.
  if (limpo.includes("..") || limpo.startsWith(".") || limpo.endsWith("."))
    return null;
  return limpo;
}

/** Separa nome e sobrenome, descartando sufixos e particulas que nao viram e-mail. */
export function separarNome(nomeCompleto: string): Permutacao | null {
  const partes = nomeCompleto
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    // "Jr", "Filho", "Neto", "Jr." nao compoem endereco corporativo.
    .filter(
      (p) => !/^(jr|junior|filho|neto|sobrinho|i{1,3}v?|s[ra])\.?$/i.test(p),
    );
  // De, Da, Do, Dos, Das, Del, Van, Von: sao particulas, nao sobrenome.
  const uteis = partes.filter(
    (p, i) => i === 0 || !/^(de|da|do|dos|das|del|van|von|e)$/i.test(p),
  );
  if (uteis.length < 2) return null;

  const nome = normalizarParte(uteis[0]);
  const sobrenome = normalizarParte(uteis[uteis.length - 1]);
  if (!nome || !sobrenome) return null;
  return { nome, sobrenome, dominio: "" };
}

/**
 * Candidatos de e-mail, sem repeticao e na ordem de probabilidade.
 * Devolve lista vazia quando falta nome, sobrenome ou dominio valido — gerar
 * com dado truncado so produz candidato que ja nasce errado.
 */
export function gerarCandidatos(
  entrada: NomeParaPermutar,
  opts: { max?: number } = {},
): string[] {
  const max = opts.max ?? 6;
  if (!entrada.nomeCompleto || !entrada.dominio) return [];
  const partes = separarNome(entrada.nomeCompleto);
  if (!partes) return [];

  const dominio = normalizarDominio(entrada.dominio);
  if (!dominio) return [];

  // PADROES_PT primeiro porque o publico do LUX e empresa brasileira; os
  // padroes EN que nao coincidem ja estao representados nele.
  const vistos = new Set<string>();
  const saida: string[] = [];
  for (const padrao of [...PADROES_PT, ...PADROES_EN]) {
    const local = padrao
      .replace("{nome}", partes.nome)
      .replace("{sobrenome}", partes.sobrenome)
      .replace("{n}", partes.nome.slice(0, 1));
    // Local com mais de 64 caracteres ou repetido nao serve (RFC 5321 / dedupe).
    if (local.length === 0 || local.length > 64) continue;
    const email = `${local}@${dominio}`;
    if (vistos.has(email)) continue;
    vistos.add(email);
    saida.push(email);
    if (saida.length >= max) break;
  }
  return saida;
}
