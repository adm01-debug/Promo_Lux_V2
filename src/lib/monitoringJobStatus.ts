/**
 * Vocabulário de status de execução (`scrape_job_status`) usado pelo
 * Monitoramento. Vive fora da página porque a página tem 1.000+ linhas e estas
 * duas regras precisam de teste próprio.
 */

/** Rótulos em PT-BR dos valores do enum (A-109: o cartão mostrava o valor cru). */
export const ROTULO_DO_STATUS: Record<string, string> = {
  pending: "Pendente",
  running: "Executando",
  working: "Executando",
  completed: "Concluído",
  failed: "Falhou",
  cancelled: "Cancelado",
};

export const rotuloDoStatus = (status: string | null | undefined): string => {
  if (!status) return "—";
  return ROTULO_DO_STATUS[status] ?? status;
};

/** Execução já encerrada não se cancela (A-087). */
export const TERMINAIS = ["completed", "failed", "cancelled"] as const;

export const podeCancelar = (status: string | null | undefined): boolean =>
  !!status && !(TERMINAIS as readonly string[]).includes(status);
