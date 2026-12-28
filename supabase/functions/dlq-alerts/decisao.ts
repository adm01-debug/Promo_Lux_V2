/**
 * Decisao de alerta da DLQ.
 *
 * Extraida de `dlq-alerts/index.ts:62-86` (etapa E162, A-127) sem mudar
 * comportamento. A regra vigente: a fila alerta quando as `consecutive`
 * ultimas capturas de saude estao todas em ou acima de `pending_critical`, e
 * nao ha alerta disparado dentro do cooldown daquela (organizacao, fila).
 *
 * Os tres silencios que importam ao negocio:
 *   - historico insuficiente: nao da para dizer que e cronicO, entao nao alarma;
 *   - pico isolado: a captura mais recente esta alta mas a anterior nao;
 *   - cooldown: o time ja foi avisado ha pouco, repetir vira ruido.
 */

export type MotivoNaoAlertar =
  | 'historico_insuficiente'
  | 'abaixo_do_limite'
  | 'em_cooldown';

export interface ConfiguracaoAlerta {
  pending_critical: number;
  consecutive: number;
  cooldown_hours: number;
}

export const LIMITE_CRITICO_PADRAO = 100;
export const CONSECUTIVAS_PADRAO = 3;
export const COOLDOWN_HORAS_PADRAO = 6;

export interface CapturaSaude {
  pending_items: number | null;
  captured_at: string;
}

export interface DecisaoAlerta {
  alertar: boolean;
  motivo?: MotivoNaoAlertar;
  limite_critico: number;
  consecutivas: number;
  pendentes_no_topo: number;
  cooldown_ms: number;
}

/**
 * @param config  linha de `dlq_alert_settings`
 * @param capturas historico da fila, MAIS RECENTE PRIMEIRO (ordem da query)
 * @param ultimoDisparo `triggered_at` do ultimo alerta da mesma (org, fila)
 * @param agora   instante da avaliacao em ms
 */
export function decidirAlerta(
  config: ConfiguracaoAlerta,
  capturas: CapturaSaude[],
  ultimoDisparo: string | null | undefined,
  agora: number,
): DecisaoAlerta {
  const limite = config.pending_critical ?? LIMITE_CRITICO_PADRAO;
  const consecutivas = config.consecutive ?? CONSECUTIVAS_PADRAO;
  const cooldownMs = (config.cooldown_hours ?? COOLDOWN_HORAS_PADRAO) * 3600_000;
  const topo = capturas[0]?.pending_items ?? 0;

  const base = {
    limite_critico: limite,
    consecutivas,
    pendentes_no_topo: topo,
    cooldown_ms: cooldownMs,
  };

  if (capturas.length < consecutivas) {
    return { alertar: false, motivo: 'historico_insuficiente', ...base };
  }

  const todasAcima = capturas
    .slice(0, consecutivas)
    .every((r) => (r.pending_items ?? 0) >= limite);
  if (!todasAcima) return { alertar: false, motivo: 'abaixo_do_limite', ...base };

  if (ultimoDisparo) {
    const desdeUltimo = agora - new Date(ultimoDisparo).getTime();
    if (desdeUltimo < cooldownMs) return { alertar: false, motivo: 'em_cooldown', ...base };
  }

  return { alertar: true, ...base };
}