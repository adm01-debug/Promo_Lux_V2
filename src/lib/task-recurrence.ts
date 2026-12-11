export type TaskRecurrence = "none" | "daily" | "weekly" | "monthly";

export const TASK_RECURRENCE_LABEL: Record<TaskRecurrence, string> = {
  none: "Nao repete",
  daily: "Diariamente",
  weekly: "Semanalmente",
  monthly: "Mensalmente",
};

/**
 * Proximo vencimento de uma tarefa recorrente a partir da data de referencia.
 * Devolve `null` quando a tarefa nao repete.
 */
export function proximoVencimento(base: Date, recurrence: TaskRecurrence): Date | null {
  if (recurrence === "none") return null;
  const d = new Date(base.getTime());
  if (recurrence === "daily") {
    d.setDate(d.getDate() + 1);
    return d;
  }
  if (recurrence === "weekly") {
    d.setDate(d.getDate() + 7);
    return d;
  }
  // Mensal: 31/01 + 1 mes cai em 28/02, nao em 03/03.
  const diaOriginal = d.getDate();
  d.setDate(1);
  d.setMonth(d.getMonth() + 1);
  const ultimoDiaDoMes = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(diaOriginal, ultimoDiaDoMes));
  return d;
}
