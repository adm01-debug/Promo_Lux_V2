import { motion } from "framer-motion";
import { History, UserCog, X, RefreshCw, Activity, UserCheck, Loader2, Plus } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { DataError } from "@/components/lux/DataError";
import { traduzirErroTecnico } from "@/lib/mensagensDeErro";
import {
  useWorkspaceActivity,
  type AcaoDoWorkspace,
} from "@/hooks/useWorkspaceActivity";

const TITULO: Record<AcaoDoWorkspace, string> = {
  convite_criado: "Convite gerado",
  convite_revogado: "Convite cancelado",
  convite_aceito: "Convite aceito",
  convite_expirado: "Convite expirado",
  convite_atualizado: "Convite alterado",
  workspace_criado: "Workspace criado",
  workspace_renomeado: "Workspace renomeado",
  workspace_atualizado: "Workspace alterado",
};

const ICONE: Record<AcaoDoWorkspace, React.ComponentType<{ className?: string }>> = {
  convite_criado: Plus,
  convite_revogado: X,
  convite_aceito: UserCheck,
  convite_expirado: RefreshCw,
  convite_atualizado: RefreshCw,
  workspace_criado: Plus,
  workspace_renomeado: UserCog,
  workspace_atualizado: Activity,
};

const TOM: Record<AcaoDoWorkspace, string> = {
  convite_criado: "text-primary bg-primary/10",
  convite_revogado: "text-destructive bg-destructive/10",
  convite_aceito: "text-success bg-success/10",
  convite_expirado: "text-warning bg-warning/10",
  convite_atualizado: "text-muted-foreground bg-muted/30",
  workspace_criado: "text-primary bg-primary/10",
  workspace_renomeado: "text-info bg-info/10",
  workspace_atualizado: "text-muted-foreground bg-muted/30",
};

/**
 * A-105: antes esta lista vivia em `useState` e sumia ao recarregar — outro
 * admin nunca via o que tinha sido feito. Agora lê a trilha de auditoria
 * persistida do workspace (convites e dados da organização).
 */
export const ActivityHistory = ({ orgId }: { orgId: string | null }) => {
  const { data: atividade = [], isLoading, error, refetch, isFetching } = useWorkspaceActivity(orgId);

  if (!orgId) return null;
  if (!isLoading && !error && atividade.length === 0) return null;

  return (
    <div className="glass rounded-lg overflow-hidden">
      <div className="p-4 border-b border-border/40 flex items-center justify-between">
        <h3 className="font-semibold text-foreground text-sm flex items-center gap-2">
          <History className="h-4 w-4 text-primary" />
          Atividade do workspace
        </h3>
        <button
          onClick={() => refetch()}
          disabled={isFetching}
          className="text-[10px] text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1 disabled:opacity-50"
        >
          {isFetching ? <Loader2 className="h-3 w-3 animate-spin" /> : <RefreshCw className="h-3 w-3" />}
          Atualizar
        </button>
      </div>

      {error ? (
        <div className="p-4">
          <DataError
            message={`Não foi possível carregar a atividade: ${traduzirErroTecnico((error as Error).message)}`}
            onRetry={() => refetch()}
          />
        </div>
      ) : isLoading ? (
        <div className="p-4 space-y-2">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-10 w-full" />
          ))}
        </div>
      ) : (
        <ul className="divide-y divide-border/20">
          {atividade.map((a) => {
            const Icon = ICONE[a.acao];
            return (
              <motion.li
                key={a.id}
                initial={{ opacity: 0, x: -6 }}
                animate={{ opacity: 1, x: 0 }}
                className="p-3 flex items-start gap-3"
              >
                <div className={`h-7 w-7 rounded-md flex items-center justify-center flex-shrink-0 ${TOM[a.acao]}`}>
                  <Icon className="h-3.5 w-3.5" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-foreground">{TITULO[a.acao]}</p>
                  <p className="text-[11px] text-muted-foreground truncate">
                    {a.detalhe}
                    {a.autor && <> · por {a.autor}</>}
                  </p>
                </div>
                <span className="text-[10px] text-muted-foreground flex-shrink-0 mt-0.5">
                  {new Date(a.created_at).toLocaleString("pt-BR", {
                    day: "2-digit",
                    month: "2-digit",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </span>
              </motion.li>
            );
          })}
        </ul>
      )}

      <div className="px-4 py-2 border-t border-border/30 bg-secondary/10 text-[10px] text-muted-foreground">
        Entradas, saídas e mudanças de papel ficam no histórico de membros, logo abaixo.
      </div>
    </div>
  );
};
