import { LifecycleSection } from "@/components/lux/company-detail/LifecycleSection";
import { lifecycleBadgeClass, lifecycleLabel } from "@/components/lux/company-filters-utils";
import type { CompanyLifecycle } from "@/hooks/useCompanyLifecycle";

interface LifecycleTabProps {
  ciclo: CompanyLifecycle | undefined;
  isLoading: boolean;
}

export const LifecycleTab = ({ ciclo, isLoading }: LifecycleTabProps) => (
  <>
    <div className="flex items-center gap-2 flex-wrap">
      <span className={`text-[10px] px-1.5 py-0.5 rounded border font-medium ${lifecycleBadgeClass(ciclo?.stage)}`}>
        {lifecycleLabel(ciclo?.stage)}
      </span>
      {ciclo?.changedAt && (
        <span className="text-[10px] text-muted-foreground">
          desde {new Date(ciclo.changedAt).toLocaleDateString("pt-BR")}
        </span>
      )}
    </div>
    <LifecycleSection transitions={ciclo?.transitions ?? []} isLoading={isLoading} />
  </>
);
