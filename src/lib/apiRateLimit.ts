/**
 * Consumo da API pública por chave (tabela `api_rate_limits`).
 *
 * A janela é de uma hora e quem incrementa o contador é
 * `public.check_api_key_rate_limit`, chamada só pela edge `public-api` a cada
 * requisição autenticada. A tabela tem política de SELECT para o dono da chave
 * (`users_view_own_api_rate_limits`), mas nenhuma tela lia esses dados — o
 * painel de chaves mostrava apenas "último uso". Este módulo transforma as
 * linhas da janela corrente no número que o cliente precisa ver.
 *
 * Nunca chame a RPC para ler o consumo: ela incrementa o contador.
 */

/** Limite de requisições por hora da API pública. */
export const LIMITE_REQUISICOES_POR_HORA = 600;

/** Acima deste percentual o painel avisa que a cota está acabando. */
export const PERCENTUAL_DE_ATENCAO = 80;

export interface JanelaDeRateLimit {
  api_key_id: string;
  window_start: string;
  count: number;
}

export interface ConsumoDaChave {
  /** Requisições já contadas na hora corrente. */
  requisicoesNaHora: number;
  /** Maior contagem observada nas horas já fechadas da janela consultada. */
  picoAnterior: number;
  /** Quando o contador da hora corrente zera. */
  reiniciaEm: Date;
  /** Percentual do limite já consumido (0–100, arredondado). */
  percentualDoLimite: number;
}

/**
 * Consumo de uma chave a partir das linhas de `api_rate_limits`.
 *
 * `agora` é injetado para o cálculo ser determinístico em teste. A janela vira
 * a cada hora cheia em UTC (`date_trunc('hour', now())` roda em UTC no Supabase),
 * para não depender do fuso do navegador.
 */
export function calcularConsumoDaChave(
  janelas: readonly JanelaDeRateLimit[],
  agora: Date,
  /** Teto da organiza??o (gap G4). Sem informar, usa o padr?o de 600/h. */
  limite: number = LIMITE_REQUISICOES_POR_HORA,
): ConsumoDaChave {
  const inicioDaHora = new Date(agora);
  inicioDaHora.setUTCMinutes(0, 0, 0);

  let requisicoesNaHora = 0;
  let picoAnterior = 0;

  for (const janela of janelas) {
    const inicio = new Date(janela.window_start);
    if (Number.isNaN(inicio.getTime())) continue;

    if (inicio.getTime() === inicioDaHora.getTime()) {
      requisicoesNaHora += janela.count;
    } else if (inicio.getTime() < inicioDaHora.getTime()) {
      picoAnterior = Math.max(picoAnterior, janela.count);
    }
  }

  const reiniciaEm = new Date(inicioDaHora);
  reiniciaEm.setUTCHours(reiniciaEm.getUTCHours() + 1);

  return {
    requisicoesNaHora: requisicoesNaHora,
    picoAnterior,
    reiniciaEm,
    percentualDoLimite: Math.min(
      100,
      Math.round((requisicoesNaHora / Math.max(1, limite)) * 100),
    ),
  };
}

/** `true` quando o uso da hora corrente passou do ponto de atenção. */
export function consumoEmAtencao(consumo: ConsumoDaChave): boolean {
  return consumo.percentualDoLimite >= PERCENTUAL_DE_ATENCAO;
}