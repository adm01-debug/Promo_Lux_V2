/**
 * Etapas 118 e 119 (G20-1): validacao de empresa no lado do servidor.
 *
 * O front valida CNPJ com digitos verificadores (`src/lib/cnpj.ts`), mas a API
 * publica copiava os campos recebidos sem validar nada. Resultado: `cnpj` com
 * pontuacao entrava no banco e NUNCA casava com `cnpj_enrich_cache`, que exige
 * `^[0-9]{14}$` (`20260723163333_*.sql:4`) — o cliente pagava a consulta de
 * enriquecimento de novo, toda vez.
 *
 * Reaproveita as regras de `src/lib/cnpj.ts:22-38`; a copia existe porque a edge
 * function roda em Deno e nao importa de `src/`. Se a regra mudar, mude nos dois.
 */

/** Remove qualquer caractere nao numerico. */
export function normalizeCnpj(cnpj: string): string {
  return (cnpj ?? "").replace(/\D+/g, "");
}

/** 14 digitos + os dois digitos verificadores. Rejeita sequencias repetidas. */
export function isValidCnpj(cnpj: string): boolean {
  const digits = normalizeCnpj(cnpj);
  if (digits.length !== 14) return false;
  if (/^(\d)\1+$/.test(digits)) return false;

  const calc = (base: string, weights: number[]): number => {
    const sum = base
      .split("")
      .reduce((acc, d, i) => acc + Number(d) * weights[i], 0);
    const rest = sum % 11;
    return rest < 2 ? 0 : 11 - rest;
  };

  const w1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  const w2 = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  const d1 = calc(digits.slice(0, 12), w1);
  const d2 = calc(digits.slice(0, 12) + d1, w2);
  return d1 === Number(digits[12]) && d2 === Number(digits[13]);
}

// Deliberadamente permissivo: o objetivo e barrar o que quebra a tela e o
// agrupamento, nao recusar e-mail corporativo exotico que hoje funciona.
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function isHttpUrl(value: string): boolean {
  try {
    const u = new URL(value);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

/**
 * Valida o payload de escrita de `companies`. Devolve a lista de erros; lista
 * vazia significa payload aceito. Campos ausentes nunca sao erro — a API
 * aceita PATCH parcial.
 */
export function validateCompanyPayload(
  body: Record<string, unknown>,
): string[] {
  const erros: string[] = [];

  const texto = (campo: string): string | null => {
    const v = body[campo];
    if (v === undefined || v === null) return null;
    return typeof v === "string" ? v : null;
  };

  const cnpj = texto("cnpj");
  if (cnpj !== null && cnpj.trim() !== "" && !isValidCnpj(cnpj)) {
    erros.push("cnpj invalido: envie os 14 digitos de um CNPJ real");
  }

  const email = texto("email");
  if (email !== null && email.trim() !== "" && !EMAIL_RE.test(email.trim())) {
    erros.push("email invalido");
  }

  for (const campo of ["website", "linkedin_url", "instagram_url"] as const) {
    const v = texto(campo);
    if (v === null || v.trim() === "") continue;
    if (campo === "instagram_url") {
      // Aceita "@perfil" e "perfil", que a UI ja trata.
      if (!isHttpUrl(v) && !/^@?[\w.]{1,30}$/.test(v.trim())) {
        erros.push(`${campo} invalido`);
      }
      continue;
    }
    if (!isHttpUrl(v))
      erros.push(`${campo} deve comecar com http:// ou https://`);
  }

  // Nome vazio so e erro quando o campo veio no payload: PATCH sem nome e
  // valido, `name: ""` nao e (apaga o registro da lista).
  const name = body["name"];
  if (name !== undefined && name !== null) {
    if (typeof name !== "string" || name.trim() === "") {
      erros.push("name nao pode ficar vazio");
    }
  }

  return erros;
}
