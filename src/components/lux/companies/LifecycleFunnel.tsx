import { motion } from "framer-motion";
import { Filter } from "lucide-react";
import { Button } from "@/components/ui/button";
import { lifecycleBadgeClass, lifecycleLabel, LIFECYCLE_STAGES, type LifecycleStage } from "@/components/lux/company-filters-utils";
import { contarPorEstagio } from "@/components/lux/companies/lifecycle-funnel-utils";

/** Cor sólida de cada barra do funil (a paleta dos selos é translúcida). */
const COR_BARRA: Record<LifecycleStage, string> = {
  lead: "bg-muted-foreground/40",
  mql: "bg-info",
  sql: "bg-primary",
  oportunidade: "bg-warning",
  cliente: "bg-success",
  churn: "bg-destructive",
};

interface LifecycleFunnelProps {
  /** Uma linha por empresa; o estágio nulo conta como `lead` (padrão do banco). */
  linhas?: { lifecycleStage?: string | null }[];
  /**
   * A-106: contagem exata por estágio vinda do banco (`company_facet_counts`).
   * Quando vem, manda nela — `linhas` só alimentava a amostra de 5.000.
   */
  contagens?: { valor: string; total: number }[];
  /** Estágios já filtrados na lista. */
  selected?: Set<string>;
  /** Clique em um estágio alterna o filtro da lista. */
  onToggle?: (stage: LifecycleStage) => void;
}

/**
 * Item 29 — funil do ciclo de vida. O banco deriva o estágio de cada empresa
 * (score, resposta de campanha, negócio ganho/perdido); este painel só mostra o
 * retrato e deixa filtrar a lista por estágio com um clique.
 */
export const LifecycleFunnel = ({ linhas = [], contagens, selected, onToggle }: LifecycleFunnelProps) => {
  const etapas = contagens
    ? LIFECYCLE_STAGES.map((e) => ({
        value: e.value,
        count: contagens.find((c) => c.valor === e.value)?.total ?? 0,
      }))
    : contarPorEstagio(linhas);
  const total = etapas.reduce((soma, e) => soma + e.count, 0);
  if (total === 0) return null;

  return (
    <div className="glass rounded-lg p-3 space-y-2.5">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <span className="text-xs font-medium text-foreground">Funil de ciclo de vida</span>
        <span className="text-[10px] text-muted-foreground flex items-center gap-1">
          <Filter className="h-3 w-3" />
          {total} empresa(s) — clique no estágio para filtrar
        </span>
      </div>

      <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-secondary/40">
        {etapas.filter((e) => e.count > 0).map((e) => (
          <motion.div
            key={e.value}

            initial={{ width: 0 }}
            animate={{ width: `${(e.count / total) * 100}%` }}
            transition={{ duration: 0.35, ease: "easeOut" }}
            className={COR_BARRA[e.value]}
            title={`${lifecycleLabel(e.value)}: ${e.count}`}
          />
        ))}
      </div>

      <div className="flex flex-wrap gap-1.5">
        {etapas.map((e) => {
          const ativo = selected?.has(e.value) ?? false;
          return (
            <Button
              key={e.value}
              type="button"
              size="sm"
              variant="outline"
              aria-pressed={ativo}
              onClick={() => onToggle?.(e.value)}
              className={`h-7 gap-1 text-[10px] ${lifecycleBadgeClass(e.value)} ${ativo ? "ring-1 ring-primary/60" : ""}`}
            >
              {lifecycleLabel(e.value)}
              <span className="font-mono font-semibold">{e.count}</span>
            </Button>
          );
        })}
      </div>
    </div>
  );
};
