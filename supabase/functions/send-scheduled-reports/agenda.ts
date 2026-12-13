// Regra de "esta na hora de enviar" dos relatorios agendados (etapa 143).
//
// Fica fora do `index.ts` para poder ser testada como COMPORTAMENTO: e esta
// funcao que decide se um agendamento dispara, e um erro aqui e silencioso
// (o cron responde 200 com `due: 0` e ninguem recebe nada).
//
// A regra anterior exigia que o dia da execucao fosse EXATAMENTE
// `day_of_week`/`day_of_month`. Bastava a funcao nao rodar naquele dia — deploy,
// incidente, limite da plataforma — para o relatorio semanal/mensal nao ser
// enviado no periodo inteiro. Agora o envio acontece na primeira execucao em
// que o horario alvo ja passou dentro do periodo corrente, e `last_sent_at`
// continua impedindo um segundo envio no mesmo periodo.

export type Frequencia = "daily" | "weekly" | "monthly";

export interface AgendaDoRelatorio {
  frequency: Frequencia;
  day_of_week: number | null;
  day_of_month: number | null;
  hour_utc: number;
  last_sent_at: string | null;
}

/** Inicio do periodo corrente conforme a frequencia, em UTC. */
export function periodStart(now: Date, frequency: Frequencia): Date {
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  if (frequency === "weekly") {
    // Semana ISO comecando na segunda-feira.
    const dow = (d.getUTCDay() + 6) % 7;
    d.setUTCDate(d.getUTCDate() - dow);
  } else if (frequency === "monthly") {
    d.setUTCDate(1);
  }
  return d;
}

/** Instante em que o agendamento vence dentro do periodo corrente. */
export function devidoEm(r: AgendaDoRelatorio, now: Date): Date {
  const d = periodStart(now, r.frequency);
  if (r.frequency === "weekly") {
    // `day_of_week` segue `Date.getUTCDay()` (0 = domingo); o periodo comeca na
    // segunda, entao o deslocamento e (dia + 6) % 7.
    const alvo = r.day_of_week ?? 1;
    d.setUTCDate(d.getUTCDate() + ((alvo + 6) % 7));
  } else if (r.frequency === "monthly") {
    // Sem dia escolhido (coluna nullable por legado) vale o dia 1.
    d.setUTCDate(r.day_of_month ?? 1);
  }
  d.setUTCHours(r.hour_utc, 0, 0, 0);
  return d;
}

export function isDue(r: AgendaDoRelatorio, now: Date): boolean {
  const inicio = periodStart(now, r.frequency);
  if (r.last_sent_at && new Date(r.last_sent_at) >= inicio) return false;
  return now >= devidoEm(r, now);
}
