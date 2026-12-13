// D7 do GAPS-ENTERPRISE -- orquestrador waterfall de enriquecimento com
// rastreio de custo.
//
// O provider real (LeadContact, Lusha, ...) fica fora deste modulo: aqui so
// vive a REGRA -- em que ordem tentar, quando parar, o que gravar de resultado
// e quanto custou. Assim a regra e testavel sem rede e o orquestrador de edge
// (`oracle-enrich-contact`) so injeta os executores.
//
// Persistencia: cada tentativa vira uma linha em `enrichment_provider_runs`
// (migration 20261213140000_enrichment_provider_cost_d7.sql), com
// `attempt_order` = posicao no waterfall e `cost_estimated` vindo de
// `enrichment_provider_pricing`.

export type CapacidadeDeEnriquecimento = "email" | "phone";

export type StatusDeProvider = "hit" | "miss" | "error" | "skipped";

export interface ResultadoDeProvider {
  status: StatusDeProvider;
  /** campos efetivamente preenchidos por este provider (para auditoria de custo) */
  campos: string[];
  httpStatus?: number;
  erro?: string;
}

export interface ExecutorDeProvider {
  /** nome gravado em enrichment_provider_runs.provider (ex.: "leadcontact") */
  provider: string;
  execution: (capacidade: CapacidadeDeEnriquecimento) => Promise<ResultadoDeProvider>;
}

export interface PassoDoWaterfall {
  provider: string;
  capability: CapacidadeDeEnriquecimento;
  attempt_order: number;
  status: StatusDeProvider;
  fields_found: string[];
  cost_estimated: number;
  latency_ms: number;
  http_status: number | null;
  error_message: string | null;
}

export interface TabelaDePrecos {
  provider: string;
  capability: CapacidadeDeEnriquecimento | "both";
  unit_cost_usd: number;
}

/** Preco de uma chamada do provider para a capacidade; sem linha, custo 0. */
export function precoPorChamada(
  precos: readonly TabelaDePrecos[],
  provider: string,
  capacidade: CapacidadeDeEnriquecimento,
): number {
  const exato = precos.find((p) => p.provider === provider && p.capability === capacidade);
  if (exato) return exato.unit_cost_usd;
  const ambos = precos.find((p) => p.provider === provider && p.capability === "both");
  return ambos ? ambos.unit_cost_usd : 0;
}

/**
 * Roda os executores em ordem e para no primeiro `hit` -- o waterfall so gasta
 * credito do proximo provider quando o anterior nao entregou o dado. Erro nao
 * interrompe a cadeia (o proximo provider ainda pode achar); so `hit` para.
 * Os executores depois do primeiro `hit` nao sao chamados e nao viram linha.
 */
export async function executarWaterfall(
  executores: readonly ExecutorDeProvider[],
  capacidade: CapacidadeDeEnriquecimento,
  precos: readonly TabelaDePrecos[],
  agora: () => number = () => Date.now(),
): Promise<PassoDoWaterfall[]> {
  const passos: PassoDoWaterfall[] = [];
  for (let i = 0; i < executores.length; i++) {
    const executor = executores[i];
    const inicio = agora();
    let resultado: ResultadoDeProvider;
    try {
      resultado = await executor.execution(capacidade);
    } catch (err) {
      resultado = { status: "error", campos: [], erro: (err as Error)?.message ?? "erro desconhecido" };
    }
    const latencia = Math.max(0, Math.round(agora() - inicio));
    passos.push({
      provider: executor.provider,
      capability: capacidade,
      attempt_order: i + 1,
      status: resultado.status,
      fields_found: resultado.campos,
      cost_estimated: precoPorChamada(precos, executor.provider, capacidade),
      latency_ms: latencia,
      http_status: resultado.httpStatus ?? null,
      error_message: resultado.erro ?? null,
    });
    if (resultado.status === "hit") break;
  }
  return passos;
}

/** Custo total de uma tentativa (soma das linhas que de fato rodaram). */
export function custoDaTentativa(passos: readonly PassoDoWaterfall[]): number {
  const total = passos.reduce((soma, p) => soma + p.cost_estimated, 0);
  return Math.round(total * 1_000_000) / 1_000_000;
}

/** Linha pronta para o insert em `enrichment_provider_runs`. */
export function linhaDeCusto(
  organizationId: string,
  contactId: string | null,
  attemptId: string,
  passo: PassoDoWaterfall,
): Record<string, unknown> {
  return {
    organization_id: organizationId,
    contact_id: contactId,
    attempt_id: attemptId,
    provider: passo.provider,
    capability: passo.capability,
    attempt_order: passo.attempt_order,
    status: passo.status,
    fields_found: passo.fields_found,
    cost_estimated: passo.cost_estimated,
    latency_ms: passo.latency_ms,
    http_status: passo.http_status,
    error_message: passo.error_message,
  };
}