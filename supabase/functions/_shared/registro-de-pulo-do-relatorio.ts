// _shared/registro-de-pulo-do-relatorio.ts
//
// Registro de "periodo pulado" de um relatorio agendado em
// public.scheduled_report_runs.
//
// A-062: os caminhos de pulo de `send-scheduled-reports` saiam antes da reserva
// do periodo, que e quem cria a linha de execucao. Sem linha, a aba de
// relatorios agendados nao tinha o que mostrar — em producao havia ~30
// agendamentos e zero execucoes, sem uma palavra de motivo.
//
// Regra: registrar nunca derruba o lote. Pular e dizer por que ja e o
// resultado esperado; falha ao gravar vira aviso no log.

/** Cliente minimo: so leitura por periodo e insert, ambos com service_role. */
export interface RegistroDePuloClient {
  from: (table: string) => {
    select: (columns: string) => {
      eq: (
        column: string,
        value: string,
      ) => {
        eq: (
          column: string,
          value: string,
        ) => {
          limit: (n: number) => PromiseLike<{
            data: Array<{ id: string }> | null;
            error: { message?: string } | null;
          }>;
        };
      };
    };
    insert: (row: Record<string, unknown>) => PromiseLike<{
      error: { message?: string } | null;
    }>;
  };
}

export interface PuloDoRelatorio {
  reportId: string;
  userId: string;
  periodStart: string;
  periodEnd: string;
  motivo: string;
}

/** Limite da coluna `error_message` no painel: texto longo nao ajuda ninguem. */
export const LIMITE_DO_MOTIVO = 500;

export function montarLinhaDePulo(pulo: PuloDoRelatorio): Record<string, unknown> {
  return {
    report_id: pulo.reportId,
    user_id: pulo.userId,
    period_start: pulo.periodStart,
    period_end: pulo.periodEnd,
    status: "skipped",
    recipients_count: 0,
    error_message: pulo.motivo.slice(0, LIMITE_DO_MOTIVO),
  };
}

/**
 * Grava a linha de pulo uma unica vez por periodo. O indice unico da tabela so
 * cobre 'pending'/'sent', entao a de-duplicacao e feita aqui: sem isso o cron
 * (a cada 15 min) encheria o painel com a mesma linha.
 *
 * Devolve true quando gravou, false quando ja havia registro ou quando a
 * gravacao falhou (nunca lanca).
 */
export async function registrarPuloDoRelatorio(
  client: RegistroDePuloClient | null,
  pulo: PuloDoRelatorio,
  onWarn?: (evento: string, detalhe: string) => void,
): Promise<boolean> {
  if (!client) {
    onWarn?.("registro_de_pulo_sem_service_role", pulo.reportId);
    return false;
  }
  try {
    const { data, error: erroDaLeitura } = await client
      .from("scheduled_report_runs")
      .select("id")
      .eq("report_id", pulo.reportId)
      .eq("period_start", pulo.periodStart)
      .limit(1);
    if (erroDaLeitura) {
      onWarn?.("registro_de_pulo_leitura_falhou", erroDaLeitura.message ?? "select_error");
      return false;
    }
    if ((data ?? []).length > 0) return false;

    const { error } = await client
      .from("scheduled_report_runs")
      .insert(montarLinhaDePulo(pulo));
    if (error) {
      onWarn?.("registro_de_pulo_falhou", error.message ?? "insert_error");
      return false;
    }
    return true;
  } catch (err) {
    onWarn?.("registro_de_pulo_falhou", (err as Error).message);
    return false;
  }
}
