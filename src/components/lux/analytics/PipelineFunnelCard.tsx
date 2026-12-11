import { motion } from "framer-motion";
import { Filter, AlertCircle } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { usePipelineFunnel } from "./usePipelineFunnel";
import { totaisDoFunil } from "@/lib/pipeline-funnel";

const moeda = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  maximumFractionDigits: 0,
});

/** Funil pelas etapas reais do pipeline (`deal_stages`), e não o fixo de campanha. */
export const PipelineFunnelCard = () => {
  const { data: linhas = [], isLoading, error } = usePipelineFunnel();
  const totais = totaisDoFunil(linhas);
  const maior = Math.max(1, ...linhas.map((l) => l.negocios));

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="glass rounded-lg p-5"
    >
      <h3 className="text-sm font-semibold text-foreground mb-1 flex items-center gap-2">
        <Filter className="h-4 w-4 text-primary" />
        Funil por etapa do negócio
      </h3>
      <p className="text-xs text-muted-foreground mb-4">
        Etapas configuradas pela organização — {totais.negocios} negócio(s),{" "}
        <span className="font-mono text-foreground">{moeda.format(totais.valor)}</span> em pipeline.
      </p>

      {isLoading ? (
        <div className="space-y-2">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-8 w-full rounded" />
          ))}
        </div>
      ) : error ? (
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <AlertCircle className="h-4 w-4 text-destructive" />
          Não foi possível carregar as etapas do pipeline.
        </div>
      ) : linhas.length === 0 ? (
        <p className="text-xs text-muted-foreground">
          Nenhuma etapa de negócio configurada ainda.
        </p>
      ) : (
        <div className="space-y-1.5">
          {linhas.map((l, i) => (
            <div key={l.id} className="flex items-center gap-3" title={`${l.nome}: ${l.pct}% dos negócios`}>
              <span className="w-24 shrink-0 truncate text-[11px] text-muted-foreground">{l.nome}</span>
              <div className="h-5 flex-1 rounded bg-secondary/40 overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.max(2, (l.negocios / maior) * 100)}%` }}
                  transition={{ delay: i * 0.05, duration: 0.5 }}
                  className="h-full rounded"
                  style={{ backgroundColor: l.cor }}
                />
              </div>
              <span className="w-10 shrink-0 text-right font-mono text-[11px] text-foreground">{l.negocios}</span>
              <span className="w-20 shrink-0 text-right font-mono text-[10px] text-muted-foreground">
                {moeda.format(l.valor)}
              </span>
            </div>
          ))}
        </div>
      )}
    </motion.div>
  );
};
