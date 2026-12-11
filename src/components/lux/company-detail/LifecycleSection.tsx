import { ArrowRight, History } from "lucide-react";
import { lifecycleBadgeClass, lifecycleLabel } from "@/components/lux/company-filters-utils";
import type { LifecycleTransition } from "@/hooks/useCompanyLifecycle";

const dataCurta = (iso: string) =>
  new Date(iso).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "2-digit", hour: "2-digit", minute: "2-digit" });

/** Item 29 — trilha de auditoria do ciclo de vida do lead. */
export const LifecycleSection = ({
  transitions, isLoading,
}: { transitions: LifecycleTransition[]; isLoading: boolean }) => {
  if (isLoading) {
    return <p className="text-xs text-muted-foreground p-1">Carregando histórico...</p>;
  }
  if (transitions.length === 0) {
    return (
      <p className="text-xs text-muted-foreground p-1">
        Nenhuma mudança de estágio registrada. O histórico começa a ser gravado a partir da primeira transição (score, resposta de campanha ou negócio fechado).
      </p>
    );
  }
  return (
    <ol className="space-y-2">
      {transitions.map((t) => (
        <li key={t.id} className="glass rounded-lg p-2.5 flex items-center gap-2 flex-wrap">
          <History className="h-3 w-3 text-muted-foreground flex-shrink-0" />
          <span className="text-[10px] text-muted-foreground font-mono">{dataCurta(t.created_at)}</span>
          <span className="text-xs text-muted-foreground">{lifecycleLabel(t.from_stage)}</span>
          <ArrowRight className="h-3 w-3 text-muted-foreground" />
          <span className={`text-[10px] px-1.5 py-0.5 rounded border font-medium ${lifecycleBadgeClass(t.to_stage)}`}>
            {lifecycleLabel(t.to_stage)}
          </span>
          {t.reason && (
            <span className="text-[10px] text-muted-foreground ml-auto">{t.reason}</span>
          )}
        </li>
      ))}
    </ol>
  );
};
