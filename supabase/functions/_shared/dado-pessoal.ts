// ============================================================================
// _shared/dado-pessoal.ts
// E178 — tira dado pessoal dos registros tecnicos.
//
// O plano de conformidade prometia que telefone e e-mail de cliente nao
// ficassem nos logs das funcoes; existia mascaramento na leitura do banco e um
// caso isolado no cliente da Lusha, mas nada no caminho comum. Aqui fica o
// filtro unico usado pelos registradores (`logEstruturado` e `OracleLogger`).
//
// Regra: mascara o valor mas deixa o formato reconhecivel, porque quem le o log
// precisa saber que havia um e-mail ali. `fulano@empresa.com` vira
// `f***@e***.com`; `(41) 99999-0000` vira `*****0000`. Basta para depurar,
// nao basta para identificar a pessoa.
//
// Nao e cifra e nao e anonimizacao irreversivel: e limpeza de log. A trilha de
// auditoria (`audit_logs`) NAO passa por aqui — ela tem base legal propria.
// ============================================================================

const MASCARA = "***";

/** E-mail: mantem a 1a letra e o dominio registrado. `a@b.com.br` -> `a***@b***.com.br`. */
export function mascararEmail(texto: string): string {
  return texto.replace(
    /\b([A-Za-z0-9._%+-]+)@([A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,})\b/g,
    (_todo, local: string, dominio: string) => {
      // `empresa.com` -> `e***.com`, `algo.com.br` -> `a***.com.br`: guarda o
      // dominio registrado inteiro (o que aparece depois do 1o ponto), so
      // esconde a primeira letra.
      const resto = dominio.includes(".") ? dominio.slice(dominio.indexOf(".")) : "";
      return `${local[0]}${MASCARA}@${dominio[0]}${MASCARA}${resto}`;
    },
  );
}

/**
 * Telefone brasileiro. Deixa os 4 ultimos digitos, que e o que o operador usa
 * para conferir com o cliente, e apaga o resto (DDD e prefixo).
 */
export function mascararTelefone(texto: string): string {
  // Com DDD entre parenteses: (41) 99999-0000, (41) 3333-4444
  const comParen = texto.replace(
    /\(\s*\d{2}\s*\)\s*(\d{4,5})[-\s]?(\d{4})\b/g,
    (_t, prefixo: string, fim: string) => `(${"*".repeat(2)}) ${"*".repeat(prefixo.length)}-${fim}`,
  );
  // Com +55: +55 41 99999-0000
  const internacional = comParen.replace(
    /\+\s*55\s*\d{2}\s*(\d{4,5})[-\s]?(\d{4})\b/g,
    (_t, prefixo: string, fim: string) => `+55 ** ${"*".repeat(prefixo.length)}-${fim}`,
  );
  // Sem DDD: 99999-0000 isolado
  return internacional.replace(
    /\b(9?\d{4})[-\s]?(\d{4})\b/g,
    (_t, prefixo: string, fim: string) => `${"*".repeat(prefixo.length)}-${fim}`,
  );
}

/** CPF (11 digitos) e CNPJ (14) com ou sem pontuacao. */
export function mascararDocumento(texto: string): string {
  const cnpj = texto.replace(
    /\b\d{2}\.?\d{3}\.?\d{3}\/?\d{4}-?\d{2}\b/g,
    (t) => `${"*".repeat(t.replace(/\D/g, "").length - 4)}${t.replace(/\D/g, "").slice(-4)}`,
  );
  return cnpj.replace(
    /\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/g,
    (t) => `${"*".repeat(t.replace(/\D/g, "").length - 4)}${t.replace(/\D/g, "").slice(-4)}`,
  );
}

/**
 * Token/segredo que vazou para dentro de uma mensagem de erro: chave de API,
 * JWT, `Bearer xyz`. Nao tenta adivinhar o formato — apaga a string inteira.
 */
export function mascararToken(texto: string): string {
  return texto
    .replace(/\bBearer\s+[A-Za-z0-9._~+/-]+=*/gi, `Bearer ${MASCARA}`)
    .replace(/\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}/g, MASCARA)
    .replace(/\b(sb[a-z]?|sk|pk|rk)_(live|test|publishable|secret)?_?[A-Za-z0-9_-]{18,}/g, MASCARA)
    .replace(/\b(sk|pk|rk)-[A-Za-z0-9_-]{18,}/g, MASCARA);
}

/** Todos os filtros, nesta ordem (token antes dos demais, que pode conter `@`). */
export function limparDadoPessoal(texto: string): string {
  if (!texto) return texto;
  let saida = mascararToken(texto);
  saida = mascararEmail(saida);
  saida = mascararTelefone(saida);
  saida = mascararDocumento(saida);
  return saida;
}

/**
 * Versao para objetos de log: limpa as strings, inclusive dentro de objetos e
 * arrays aninhados, sem tocar em numeros, booleanos e nulos. Ciclo nao estoura
 * — devolve `"[ciclo]"`, porque log nao pode derrubar a requisicao.
 */
export function limparDadoPessoalProfundo<T>(valor: T, vistos = new WeakSet<object>()): T {
  if (typeof valor === "string") return limparDadoPessoal(valor) as unknown as T;
  if (valor === null || typeof valor !== "object") return valor;
  if (vistos.has(valor as object)) return "[ciclo]" as unknown as T;
  vistos.add(valor as object);

  if (Array.isArray(valor)) {
    return valor.map((v) => limparDadoPessoalProfundo(v, vistos)) as unknown as T;
  }
  const saida: Record<string, unknown> = {};
  for (const [chave, v] of Object.entries(valor as Record<string, unknown>)) {
    saida[chave] = limparDadoPessoalProfundo(v, vistos);
  }
  return saida as unknown as T;
}