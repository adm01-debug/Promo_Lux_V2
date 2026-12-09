/**
 * Agenda do agendador de workflows (`run-scheduled`).
 *
 * Modulo proprio (sem puxar o client Supabase) para o card da tela e os testes
 * usarem a mesma regra que o motor aplica em `supabase/functions/workflow-engine/agenda.ts`.
 */

/** Sem `schedule_minutes` no config, o motor usa 6 horas. */
export const JANELA_PADRAO_MINUTOS = 360;

/**
 * Periodos oferecidos na tela. `0` = so pelo botao "Executar Agora";
 * `null` nao entra na lista — significa "nunca configurado" (padrao do motor).
 */
export const AGENDA_OPCOES: { minutos: number; label: string }[] = [
  { minutos: 0, label: "Manual (só quando eu executar)" },
  { minutos: 15, label: "A cada 15 minutos" },
  { minutos: 60, label: "A cada 1 hora" },
  { minutos: 360, label: "A cada 6 horas" },
  { minutos: 720, label: "A cada 12 horas" },
  { minutos: 1440, label: "A cada 24 horas" },
];

export function agendaDoWorkflow(config: Record<string, unknown> | null | undefined): number | null {
  const valor = config?.schedule_minutes;
  if (typeof valor !== "number" || !Number.isFinite(valor) || valor < 0) return null;
  return Math.round(valor);
}

export function rotuloDaAgenda(minutos: number | null): string {
  if (minutos === null) return "Padrão (a cada 6 h)";
  const opcao = AGENDA_OPCOES.find((o) => o.minutos === minutos);
  if (opcao) return opcao.label;
  if (minutos < 60) return `A cada ${minutos} minutos`;
  const horas = minutos / 60;
  return `A cada ${Number.isInteger(horas) ? horas : horas.toFixed(1)} horas`;
}