// C6 — janela de envio por fuso do destinatario.
// Regra explicita (nao e' modelo): a campanha diz em que horas locais e em que
// dias da semana pode disparar; o motor respeita e reagenda o que ficou fora.

export interface SendWindowConfig {
  /** Quando false, nada muda: envio liberado 24/7. */
  enabled: boolean;
  /** Hora local (0-23) em que a janela abre. */
  startHour: number;
  /** Hora local (1-24) em que a janela fecha (exclusiva). */
  endHour: number;
  /** Dias ISO permitidos: 1=segunda ... 7=domingo. */
  days: number[];
}

export const JANELA_PADRAO: SendWindowConfig = {
  enabled: false,
  startHour: 8,
  endHour: 18,
  days: [1, 2, 3, 4, 5],
};

export const FUSO_PADRAO = "America/Sao_Paulo";

/** Fuso valido, ou o padrao da operacao (nunca lanca). */
export function fusoValido(timeZone: string | null | undefined): string {
  if (!timeZone) return FUSO_PADRAO;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone }).format(new Date());
    return timeZone;
  } catch {
    return FUSO_PADRAO;
  }
}

/**
 * Diferenca em minutos entre a hora local do fuso e UTC no instante dado.
 * Positivo a leste de Greenwich. Ex.: America/Sao_Paulo -> -180.
 */
function deslocamentoMinutos(instante: Date, timeZone: string): number {
  const partes = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit",
  }).formatToParts(instante);

  const valor = (tipo: string) => Number(partes.find((p) => p.type === tipo)?.value ?? 0);
  const comoUtc = Date.UTC(
    valor("year"), valor("month") - 1, valor("day"),
    valor("hour") % 24, valor("minute"), valor("second"),
  );
  return Math.round((comoUtc - instante.getTime()) / 60000);
}

export interface HoraLocal {
  hora: number;
  /** ISO: 1=segunda ... 7=domingo. */
  diaSemana: number;
  ano: number;
  mes: number;
  dia: number;
}

/** Hora e dia da semana no fuso informado. */
export function horaLocal(instante: Date, timeZone: string): HoraLocal {
  const deslocamento = deslocamentoMinutos(instante, timeZone);
  const local = new Date(instante.getTime() + deslocamento * 60000);
  const diaSemanaUtc = local.getUTCDay();
  return {
    hora: local.getUTCHours(),
    diaSemana: diaSemanaUtc === 0 ? 7 : diaSemanaUtc,
    ano: local.getUTCFullYear(),
    mes: local.getUTCMonth() + 1,
    dia: local.getUTCDate(),
  };
}

/** Instante UTC correspondente a uma hora local de um dia local. */
function instanteDaHoraLocal(ano: number, mes: number, dia: number, hora: number, timeZone: string): Date {
  const chute = new Date(Date.UTC(ano, mes - 1, dia, hora, 0, 0));
  // Duas passadas: a primeira acerta o fuso, a segunda corrige quando a
  // fronteira de horario de verao cai exatamente nesse dia.
  let alvo = new Date(chute.getTime() - deslocamentoMinutos(chute, timeZone) * 60000);
  alvo = new Date(chute.getTime() - deslocamentoMinutos(alvo, timeZone) * 60000);
  return alvo;
}

/** O instante cai dentro da janela local? Config desligada libera sempre. */
export function dentroDaJanela(instante: Date, timeZone: string, cfg: SendWindowConfig): boolean {
  if (!cfg.enabled) return true;
  const { hora, diaSemana } = horaLocal(instante, fusoValido(timeZone));
  if (!cfg.days.includes(diaSemana)) return false;
  return hora >= cfg.startHour && hora < cfg.endHour;
}

/**
 * Proximo instante em que a janela abre. Fora da janela, e' para onde o
 * destinatario e' reagendado; dentro da janela, devolve o proprio instante.
 */
export function proximaJanela(instante: Date, timeZone: string, cfg: SendWindowConfig): Date {
  if (!cfg.enabled) return instante;
  const fuso = fusoValido(timeZone);
  if (dentroDaJanela(instante, fuso, cfg)) return instante;

  const { ano, mes, dia } = horaLocal(instante, fuso);
  for (let salto = 0; salto <= 8; salto++) {
    const diaLocal = new Date(Date.UTC(ano, mes - 1, dia + salto));
    const abertura = instanteDaHoraLocal(
      diaLocal.getUTCFullYear(), diaLocal.getUTCMonth() + 1, diaLocal.getUTCDate(),
      cfg.startHour, fuso,
    );
    if (abertura.getTime() <= instante.getTime()) continue;
    const { diaSemana } = horaLocal(abertura, fuso);
    if (!cfg.days.includes(diaSemana)) continue;
    return abertura;
  }
  // Semana inteira bloqueada (config invalida): nao trava o envio para sempre.
  return instante;
}

/** Config a partir da linha da campanha, com saneamento dos valores. */
export function janelaDaCampanha(linha: {
  send_window_enabled?: boolean | null;
  send_window_start?: number | null;
  send_window_end?: number | null;
  send_window_days?: number[] | null;
} | null | undefined): SendWindowConfig {
  if (!linha) return JANELA_PADRAO;
  const inicio = Number(linha.send_window_start ?? JANELA_PADRAO.startHour);
  const fim = Number(linha.send_window_end ?? JANELA_PADRAO.endHour);
  const dias = Array.isArray(linha.send_window_days) && linha.send_window_days.length > 0
    ? linha.send_window_days.map(Number).filter((d) => d >= 1 && d <= 7)
    : JANELA_PADRAO.days;
  const valido = inicio >= 0 && fim <= 24 && inicio < fim && dias.length > 0;
  return {
    enabled: linha.send_window_enabled === true,
    startHour: valido ? inicio : JANELA_PADRAO.startHour,
    endHour: valido ? fim : JANELA_PADRAO.endHour,
    days: valido ? dias : JANELA_PADRAO.days,
  };
}
