/**
 * A-109 — erro técnico em inglês não chega ao usuário.
 *
 * O produto é PT-BR, mas ~125 avisos repassavam a mensagem crua do banco ou da
 * API ("duplicate key value violates unique constraint ...", "JWT expired",
 * "Failed to fetch"). Quem usa não é dev: a frase não ajuda em nada e assusta.
 *
 * Esta função traduz APENAS o que reconhece. Texto que não casa com nenhum
 * padrão volta igual — nunca inventamos uma explicação para um erro que não
 * sabemos ler, e nunca escondemos o texto original de quem precisa dele
 * (o relato técnico continua indo para `reportarErro`/console).
 */

import { AVISO_MFA_ADMIN } from "@/lib/mfa-policy";

interface Regra {
  /** Casa com a mensagem crua (case-insensitive quando regex tem flag i). */
  casa: RegExp;
  /** Frase em PT-BR mostrada no lugar. */
  texto: string;
}

const REGRAS: Regra[] = [
  // ---- banco: constraints ----
  {
    casa: /duplicate key value violates unique constraint/i,
    texto: "Já existe um registro com esses dados.",
  },
  {
    casa: /violates foreign key constraint/i,
    texto:
      "Este registro está ligado a outros e não pode ser alterado ou removido assim.",
  },
  {
    casa: /violates not-null constraint/i,
    texto: "Faltou preencher um campo obrigatório.",
  },
  {
    casa: /violates check constraint/i,
    texto: "Algum valor informado não é aceito pelo sistema.",
  },
  {
    casa: /value too long for type/i,
    texto: "Um dos campos passou do tamanho permitido.",
  },
  {
    casa: /invalid input syntax for type (uuid|integer|numeric|date|timestamp)/i,
    texto: "Um dos valores informados está em formato inválido.",
  },
  {
    casa: /numeric field overflow/i,
    texto: "Um número informado é grande demais.",
  },
  {
    casa: /division by zero/i,
    texto: "A conta não pôde ser feita (divisão por zero).",
  },

  // ---- banco: acesso ----
  {
    // Recusa de `public.exigir_aal2_admin()` (E011).
    casa: /segundo fator obrigatorio para administradores/i,
    texto: AVISO_MFA_ADMIN,
  },
  {
    casa: /new row violates row-level security policy/i,
    texto:
      "Você não tem permissão para gravar este registro nesta organização.",
  },
  {
    casa: /violates row-level security policy/i,
    texto: "Você não tem permissão para este registro nesta organização.",
  },
  {
    casa: /permission denied for (table|function|schema|relation)/i,
    texto: "Seu perfil não tem permissão para esta ação.",
  },
  {
    casa: /must be owner of/i,
    texto: "Seu perfil não tem permissão para esta ação.",
  },
  {
    casa: /insufficient_privilege/i,
    texto: "Seu perfil não tem permissão para esta ação.",
  },

  // ---- banco: objeto ausente / consulta ----
  {
    casa: /column .* does not exist/i,
    texto:
      "O sistema pediu um dado que não existe mais. Recarregue a página; se continuar, avise o suporte.",
  },
  {
    casa: /relation .* does not exist/i,
    texto:
      "O sistema pediu uma tabela que não existe mais. Recarregue a página; se continuar, avise o suporte.",
  },
  {
    casa: /function .* does not exist/i,
    texto:
      "Uma função do servidor não foi encontrada. Recarregue a página; se continuar, avise o suporte.",
  },
  {
    casa: /could not find the .* column/i,
    texto:
      "O sistema pediu um dado que não existe mais. Recarregue a página; se continuar, avise o suporte.",
  },
  {
    casa: /(canceling statement due to statement timeout|statement timeout)/i,
    texto:
      "A consulta demorou demais e foi interrompida. Filtre um período menor e tente de novo.",
  },
  {
    casa: /deadlock detected/i,
    texto: "Duas gravações disputaram o mesmo registro. Tente de novo.",
  },
  {
    casa: /(the result contains 0 rows|json object requested, multiple \(or no\) rows returned)/i,
    texto:
      "Registro não encontrado — ele pode ter sido removido por outra pessoa.",
  },

  // ---- login / sessão ----
  { casa: /jwt expired/i, texto: "Sua sessão expirou. Entre de novo." },
  { casa: /invalid login credentials/i, texto: "E-mail ou senha incorretos." },
  {
    casa: /email not confirmed/i,
    texto: "Confirme seu e-mail antes de entrar.",
  },
  {
    casa: /user already registered/i,
    texto: "Já existe uma conta com este e-mail.",
  },
  { casa: /password should be at least/i, texto: "A senha é curta demais." },
  {
    casa: /(invalid|missing) (api key|jwt|token)/i,
    texto: "Sua sessão não é mais válida. Entre de novo.",
  },
  {
    casa: /email rate limit exceeded/i,
    texto: "Muitos e-mails enviados em pouco tempo. Espere alguns minutos.",
  },
  {
    casa: /(for security purposes, you can only request this after|over_email_send_rate_limit)/i,
    texto: "Espere alguns segundos antes de pedir de novo.",
  },

  // ---- rede / plataforma ----
  {
    casa: /failed to fetch/i,
    texto: "Sem conexão com o servidor. Verifique a internet e tente de novo.",
  },
  {
    casa: /network ?error/i,
    texto: "Sem conexão com o servidor. Verifique a internet e tente de novo.",
  },
  {
    casa: /(networkerror when attempting to fetch|load failed)/i,
    texto: "Sem conexão com o servidor. Verifique a internet e tente de novo.",
  },
  {
    casa: /\b(aborterror|the operation was aborted|signal is aborted)\b/i,
    texto: "A operação demorou demais e foi cancelada. Tente de novo.",
  },
  {
    casa: /(timeout|timed out|etimedout)/i,
    texto: "O servidor demorou demais para responder. Tente de novo.",
  },
  {
    casa: /too many requests/i,
    texto: "Muitas tentativas em pouco tempo. Espere um pouco e tente de novo.",
  },
  {
    casa: /\b(429)\b/,
    texto: "Muitas tentativas em pouco tempo. Espere um pouco e tente de novo.",
  },
  {
    casa: /\b(502|503|504|bad gateway|service unavailable|gateway timeout)\b/i,
    texto:
      "O serviço está indisponível no momento. Tente de novo em alguns minutos.",
  },
  {
    casa: /\b(500|internal server error)\b/i,
    texto:
      "O servidor falhou ao processar. Tente de novo; se continuar, avise o suporte.",
  },
  {
    casa: /(failed to send a request to the edge function|edge function returned a non-2xx status code)/i,
    texto:
      "A função do servidor não respondeu. Tente de novo em alguns minutos.",
  },
  {
    casa: /payload too large/i,
    texto: "O arquivo ou o conteúdo enviado é grande demais.",
  },
  {
    casa: /quota|exceeded the maximum/i,
    texto: "O limite de uso do serviço foi atingido.",
  },
];

/**
 * Devolve a frase em PT-BR quando reconhece o erro; senão devolve o texto
 * original (sem `undefined`, sem "[object Object]").
 */
export function traduzirErroTecnico(bruto: unknown): string {
  const texto = textoDoErro(bruto);
  if (!texto) return "";
  for (const regra of REGRAS) {
    if (regra.casa.test(texto)) return regra.texto;
  }
  return texto;
}

/**
 * Extrai o texto de um erro vindo de qualquer lugar: `Error`, objeto de erro
 * do PostgREST/Supabase (que NÃO é `Error`), string ou qualquer outra coisa.
 */
export function textoDoErro(bruto: unknown): string {
  if (bruto == null) return "";
  if (typeof bruto === "string") return bruto.trim();
  if (bruto instanceof Error) return bruto.message.trim();
  if (typeof bruto === "object") {
    const o = bruto as Record<string, unknown>;
    for (const chave of [
      "message",
      "error_description",
      "error",
      "details",
      "hint",
    ]) {
      const v = o[chave];
      if (typeof v === "string" && v.trim()) return v.trim();
    }
  }
  return "";
}

/** Atalho: texto pronto para mostrar, com reserva quando o erro vem vazio. */
export function mensagemDeErro(
  bruto: unknown,
  reserva = "Não foi possível concluir. Tente de novo.",
): string {
  return traduzirErroTecnico(bruto) || reserva;
}
