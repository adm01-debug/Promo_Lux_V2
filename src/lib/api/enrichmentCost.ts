/**
 * D7 -- custo do enriquecimento por provider.
 *
 * Le `enrichment_cost_summary(_days)` (RPC sobre `enrichment_provider_runs`,
 * alimentada por `oracle-enrich-contact`) e a tabela de precos
 * `enrichment_provider_pricing`, que o admin edita. Sem preco cadastrado o
 * custo fica 0 -- a tela mostra "sem preco" em vez de inventar valor.
 */
import { supabase } from "@/integrations/supabase/client";

export type CapacidadeDeCusto = "email" | "phone" | "both";

export interface ResumoDeCusto {
  provider: string;
  capability: "email" | "phone";
  runs: number;
  hits: number;
  misses: number;
  errors: number;
  hit_rate: number;
  cost_estimated: number;
  cost_actual: number;
  avg_latency_ms: number | null;
  last_run_at: string | null;
}

export interface PrecoDeProvider {
  provider: string;
  capability: CapacidadeDeCusto;
  unit_cost_usd: number;
  notes: string | null;
}

const ROTULO_PROVIDER: Record<string, string> = {
  leadcontact: "LeadContact",
  lusha: "Lusha",
  hiker: "HikerAPI",
  apollo: "Apollo",
  cnpja: "CNPJá",
};

export function rotuloDoProvider(provider: string): string {
  return ROTULO_PROVIDER[provider] ?? provider;
}

/** USD com 4 casas; abaixo de 1 centavo mostra o valor real (ex.: 0,0040). */
export function formatarUsd(valor: number): string {
  const n = Number.isFinite(valor) ? valor : 0;
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: n > 0 && n < 0.01 ? 4 : 2,
    maximumFractionDigits: n > 0 && n < 0.01 ? 4 : 2,
  }).format(n);
}

/** Custo medio por acerto: o que a tela usa para dizer "quanto custa um contato". */
export function custoPorAcerto(resumo: Pick<ResumoDeCusto, "cost_estimated" | "hits">): number | null {
  if (!resumo.hits || resumo.hits <= 0) return null;
  return resumo.cost_estimated / resumo.hits;
}

/** Taxa de acerto como percentual inteiro (0-100). */
export function taxaDeAcerto(resumo: Pick<ResumoDeCusto, "hits" | "runs">): number {
  if (!resumo.runs || resumo.runs <= 0) return 0;
  return Math.round((resumo.hits / resumo.runs) * 100);
}

/** Total estimado de um periodo (soma dos providers). */
export function totalEstimado(resumos: readonly Pick<ResumoDeCusto, "cost_estimated">[]): number {
  return resumos.reduce((soma, r) => soma + (Number(r.cost_estimated) || 0), 0);
}

function normalizarResumo(row: Record<string, unknown>): ResumoDeCusto {
  return {
    provider: String(row.provider ?? ""),
    capability: row.capability === "phone" ? "phone" : "email",
    runs: Number(row.runs ?? 0),
    hits: Number(row.hits ?? 0),
    misses: Number(row.misses ?? 0),
    errors: Number(row.errors ?? 0),
    hit_rate: Number(row.hit_rate ?? 0),
    cost_estimated: Number(row.cost_estimated ?? 0),
    cost_actual: Number(row.cost_actual ?? 0),
    avg_latency_ms: row.avg_latency_ms == null ? null : Number(row.avg_latency_ms),
    last_run_at: row.last_run_at ? String(row.last_run_at) : null,
  };
}

export async function buscarResumoDeCusto(dias = 30): Promise<ResumoDeCusto[]> {
  const { data, error } = await supabase.rpc("enrichment_cost_summary", { _days: dias });
  if (error) throw new Error(error.message);
  const rows = Array.isArray(data) ? data : data ? [data] : [];
  return rows.map((r) => normalizarResumo(r as Record<string, unknown>));
}

export async function buscarPrecosDeProvider(): Promise<PrecoDeProvider[]> {
  const { data, error } = await supabase
    .from("enrichment_provider_pricing")
    .select("provider, capability, unit_cost_usd, notes")
    .order("provider");
  if (error) throw new Error(error.message);
  return (data ?? []).map((row) => ({
    provider: String(row.provider),
    capability: row.capability as CapacidadeDeCusto,
    unit_cost_usd: Number(row.unit_cost_usd ?? 0),
    notes: row.notes ?? null,
  }));
}

export async function salvarPrecoDeProvider(
  organizationId: string,
  preco: Pick<PrecoDeProvider, "provider" | "capability" | "unit_cost_usd">,
): Promise<void> {
  const { error } = await supabase
    .from("enrichment_provider_pricing")
    .upsert(
      {
        organization_id: organizationId,
        provider: preco.provider,
        capability: preco.capability,
        unit_cost_usd: preco.unit_cost_usd,
      },
      { onConflict: "organization_id,provider,capability" },
    );
  if (error) throw new Error(error.message);
}