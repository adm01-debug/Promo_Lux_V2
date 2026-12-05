/**
 * Verificacao de caixa por SMTP (RCPT TO), item 34 do mapa.
 *
 * Serve para distinguir tres casos que so o DNS nao separa:
 *  - `entregavel`: o servidor aceitou o destinatario (250/251);
 *  - `inexistente`: o servidor recusou o destinatario (550/551/553) — a caixa nao existe;
 *  - `catch_all`: o servidor aceita QUALQUER endereco do dominio, entao aceitar o
 *    destinatario nao prova nada. E medido sondando um endereco aleatorio que
 *    certamente nao existe.
 *
 * O SMTP aqui e deliberadamente minimo: EHLO, MAIL FROM, RCPT TO, RSET e QUIT.
 * Nada de autenticacao, nada de corpo de mensagem — nao sai e-mail do sistema.
 *
 * Toda falha de rede/timeout vira `indefinido`: e melhor nao saber do que
 * reprovar um e-mail bom por causa de um servidor lento.
 */

export type ResultadoSmtp =
  "entregavel" | "inexistente" | "catch_all" | "indefinido";

/** Porta 25 costuma estar bloqueada em cloud (Supabase inclusive); 587 e o fallback. */
export const PORTAS_SMTP = [25, 587] as const;
/** Remetente de sondagem. Precisa ser aceito pelo servidor sem autenticacao. */
export const REMETENTE_SONDAGEM = "verify@example.com";

const MULTILINHA = /^\d{3}-/;

/** Extrai o codigo numerico da resposta SMTP ("250 2.1.5 Ok" -> 250). */
export function codigoSmtp(linha: string): number {
  const n = Number.parseInt(linha.slice(0, 3), 10);
  return Number.isFinite(n) ? n : 0;
}

/** true quando a resposta ainda tem continuacao ("250-..." antes do "250 "). */
export function ehContinuacao(linha: string): boolean {
  return MULTILINHA.test(linha);
}

/**
 * Decisao a partir do codigo do RCPT TO do destinatario real.
 * 2xx = aceito; 550/551/553 = caixa inexistente; qualquer outra coisa = indefinido
 * (4xx e "tente depois", 5xx generico pode ser bloqueio a sondagem, nao caixa morta).
 */
export function interpretarRcpt(codigo: number): ResultadoSmtp {
  if (codigo >= 200 && codigo < 300) return "entregavel";
  if (codigo === 550 || codigo === 551 || codigo === 553) return "inexistente";
  return "indefinido";
}

/**
 * Combina as duas sondagens. So e `catch_all` quando o dominio aceitou tambem o
 * endereco aleatorio; se o aleatorio foi recusado, vale a resposta do real.
 */
export function decidirComSondagens(
  real: ResultadoSmtp,
  aleatorio: ResultadoSmtp,
): ResultadoSmtp {
  if (real === "indefinido") return "indefinido";
  if (aleatorio === "entregavel" && real === "entregavel") return "catch_all";
  return real;
}

/** Gera um local-part que quase certamente nao existe neste dominio. */
export function localPartAleatorio(
  aleatorio: () => number = Math.random,
): string {
  const alfabeto = "abcdefghijklmnopqrstuvwxyz0123456789";
  let s = "naoexiste-";
  for (let i = 0; i < 16; i++)
    s += alfabeto[Math.floor(aleatorio() * alfabeto.length)];
  return s;
}

/** Monta o comando SMTP de acordo com o que veio do servidor. */
export function comandoRcpt(endereco: string): string {
  return `RCPT TO:<${endereco}>\r\n`;
}
