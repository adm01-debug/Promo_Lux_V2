// Chave natural de uma linha de resultado de QA (etapa 166, achado G22-6).
//
// `qa-ingest-run` gravava sem chave de idempotencia: uma nova tentativa do CI,
// ou um reenvio do mesmo passo, criava um segundo registro em `qa_test_runs` e
// o painel de historico passava a contar a mesma suite duas vezes.
//
// A chave e o identificador da EXECUCAO do workflow somado ao que distingue uma
// linha da outra dentro dela (tipo, suite, rodada). Fica aqui, e nao no
// `index.ts`, para poder ser testada de verdade (o entry point e Deno + IO).

/** Campos de que a chave depende — subconjunto do payload de ingestao. */
export interface QaRunKeyInput {
  kind: string;
  suite?: string | null;
  round?: number | null;
  metadata?: Record<string, unknown>;
  /** Chave pronta, quando o CI preferir mandar a dele. */
  run_key?: string | null;
}

/** Chaves de `metadata` aceitas como identificador da execucao, nesta ordem. */
const CAMPOS_DE_EXECUCAO = ["run_key", "run_id", "github_run_id", "workflow_run_id"] as const;

const LIMITE = 200;

function identificadorDaExecucao(metadata: Record<string, unknown>): string | null {
  for (const campo of CAMPOS_DE_EXECUCAO) {
    const valor = metadata[campo];
    if (typeof valor === "number" && Number.isFinite(valor)) return String(valor);
    if (typeof valor === "string" && valor.trim() !== "") return valor.trim();
  }
  return null;
}

/**
 * Devolve a chave natural da linha, ou `null` quando o payload nao traz
 * identificador de execucao — nesse caso a gravacao continua sendo uma
 * insercao comum, porque o indice unico de `run_key` trata NULL como distinto.
 */
export function qaRunKey(entrada: QaRunKeyInput): string | null {
  if (typeof entrada.run_key === "string" && entrada.run_key.trim() !== "") {
    return entrada.run_key.trim().slice(0, LIMITE);
  }
  const execucao = identificadorDaExecucao(entrada.metadata ?? {});
  if (execucao === null) return null;
  return [execucao, entrada.kind, entrada.suite ?? "", entrada.round ?? ""]
    .join("|")
    .slice(0, LIMITE);
}
