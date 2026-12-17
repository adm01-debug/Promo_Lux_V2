/**
 * Maquina de estados de `scrape_jobs`.
 *
 * Os estados sao EXATAMENTE os do enum `scrape_job_status` em producao
 * (`pending, running, working, completed, failed, cancelled` — evidencia:
 * `supabase/migrations/20261128233000_campaigns_status_enum_verificacao.sql:42`
 * e os indices parciais de `scrape_jobs` no snapshot do banco). A versao
 * anterior previa `paused`, que nao existe no banco, e desconhecia `working`
 * e `cancelled`: um job nesses dois estados reais caia em
 * `canTransitionScrapeJob` -> `states[atual] === undefined` -> `false`, e o
 * worker recusava gravar a conclusao. O job ficava travado para sempre.
 *
 * Quem produz cada estado:
 *  - `working`: sincronia com o fornecedor (`gmaps-proxy/index.ts:199-226`),
 *    quando a busca esta rodando la fora;
 *  - `cancelled`: botao "Interromper" da tela
 *    (`JobDetailsSheet.tsx:168`, oferecido em pending/running/working);
 *  - `pending` de volta: botao "Tentar Novamente" (`JobDetailsSheet.tsx:176`,
 *    oferecido em failed).
 */

export type ScrapeJobStatus =
  | 'pending'
  | 'running'
  | 'working'
  | 'completed'
  | 'failed'
  | 'cancelled';

type ScrapeJobTransitions = Partial<Record<string, ScrapeJobStatus>>;
type ScrapeJobStateConfig = { on: ScrapeJobTransitions };

export const ScrapeJobStateMachine: {
  initial: ScrapeJobStatus;
  states: Record<ScrapeJobStatus, ScrapeJobStateConfig>;
} = {
  initial: 'pending',
  states: {
    pending: {
      on: { START: 'running', WORK: 'working', CANCEL: 'cancelled', FAIL: 'failed' }
    },
    running: {
      on: {
        WORK: 'working',
        COMPLETE: 'completed',
        FAIL: 'failed',
        CANCEL: 'cancelled'
      }
    },
    // O fornecedor esta processando: so pode terminar, falhar ou ser interrompido.
    working: {
      on: { COMPLETE: 'completed', FAIL: 'failed', CANCEL: 'cancelled' }
    },
    completed: {
      on: {} // Terminal
    },
    failed: {
      on: { RETRY: 'pending' }
    },
    // Interrompido pelo usuario: so volta pela fila, nunca sozinho.
    cancelled: {
      on: { RETRY: 'pending' }
    }
  }
};

export function canTransitionScrapeJob(current: ScrapeJobStatus, event: string): boolean {
  const state = ScrapeJobStateMachine.states[current];
  if (!state) return false;
  return !!state.on[event];
}

export function getNextScrapeJobStatus(current: ScrapeJobStatus, event: string): ScrapeJobStatus | null {
  const state = ScrapeJobStateMachine.states[current];
  if (!state) return null;
  return state.on[event] || null;
}

/** Estados a partir dos quais o evento e legal. */
export function estadosDeOrigem(evento: string): ScrapeJobStatus[] {
  return (Object.keys(ScrapeJobStateMachine.states) as ScrapeJobStatus[]).filter((estado) =>
    !!ScrapeJobStateMachine.states[estado].on[evento],
  );
}

/**
 * `pending -> completed` esconde a execucao e `completed -> running` ressuscita
 * um job ja entregue. O worker pergunta antes de gravar: se o estado atual nao
 * esta entre as origens do evento, o job fica onde esta.
 */
export function podeGravar(
  atual: ScrapeJobStatus | null | undefined,
  evento: string,
): boolean {
  if (!atual) return true;
  return canTransitionScrapeJob(atual, evento);
}
