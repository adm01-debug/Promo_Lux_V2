import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { DataError } from "@/components/lux/DataError";
import { db } from "@/integrations/supabase/withOrg";
import { useActiveOrganization } from "@/contexts/active-org-context";
import { useDemo } from "@/contexts/demo-context";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { RunEventsTimeline } from "@/components/lux/workflows/RunEventsTimeline";
import { ChevronDown, ChevronRight, Clock, ExternalLink, History, Loader2, Pause, Play, XCircle } from "lucide-react";

export type RunDoWorkflow = {
  id: string;
  status: string;
  started_at: string | null;
  completed_at: string | null;
  waiting_until: string | null;
  results: Record<string, { status?: string; companies_imported?: number; companies_scored?: number; qualified?: number }> | null;
};

const STATUS_DO_RUN: Record<string, { label: string; classe: string; icone: React.ReactNode }> = {
  running: { label: "Executando", classe: "bg-primary/20 text-primary border-primary/30", icone: <Loader2 className="h-3 w-3 animate-spin" /> },
  completed: { label: "Concluído", classe: "bg-success/20 text-success border-success/30", icone: <Play className="h-3 w-3" /> },
  success: { label: "Concluído", classe: "bg-success/20 text-success border-success/30", icone: <Play className="h-3 w-3" /> },
  failed: { label: "Falhou", classe: "bg-destructive/20 text-destructive border-destructive/30", icone: <XCircle className="h-3 w-3" /> },
  error: { label: "Falhou", classe: "bg-destructive/20 text-destructive border-destructive/30", icone: <XCircle className="h-3 w-3" /> },
  paused: { label: "Pausado", classe: "bg-warning/20 text-warning border-warning/30", icone: <Pause className="h-3 w-3" /> },
  pending: { label: "Aguardando", classe: "bg-muted-foreground/20 text-muted-foreground border-muted-foreground/30", icone: <Clock className="h-3 w-3" /> },
};

const duracao = (run: RunDoWorkflow): string => {
  if (!run.started_at) return "—";
  const inicio = new Date(run.started_at).getTime();
  const fim = run.completed_at ? new Date(run.completed_at).getTime() : Date.now();
  const segundos = Math.max(0, Math.round((fim - inicio) / 1000));
  if (segundos < 60) return `${segundos}s`;
  const minutos = Math.floor(segundos / 60);
  const resto = segundos % 60;
  if (minutos < 60) return resto ? `${minutos}min ${resto}s` : `${minutos}min`;
  const horas = Math.floor(minutos / 60);
  return `${horas}h ${minutos % 60}min`;
};

const numero = (valor: number | undefined): string =>
  valor === undefined || valor === null ? "—" : valor.toLocaleString("pt-BR");

const resumoDoRun = (run: RunDoWorkflow): { label: string; valor: string }[] => {
  const r = run.results ?? {};
  return [
    { label: "Importados", valor: numero(r.enrich?.companies_imported) },
    { label: "Scored", valor: numero(r.ipc_score?.companies_scored) },
    { label: "Qualificados", valor: numero(r.summary?.qualified) },
  ].filter((item) => item.valor !== "—");
};

interface RunHistoryDrawerProps {
  workflowId: string;
  workflowName: string;
  open: boolean;
  onOpenChange: (v: boolean) => void;
  onViewRun?: (runId: string) => void;
  /** Em modo demo não há banco: usa os runs já embutidos no workflow. */
  runsDemo?: RunDoWorkflow[];
}

/**
 * Gap F11: o card do workflow mostrava só a última execução. Este drawer lista
 * o histórico de `workflow_runs` (30 mais recentes) com status, duração e o
 * resumo de cada etapa.
 *
 * Gap A-108: cada execução abre a linha do tempo passo a passo
 * (`workflow_run_events`), que até aqui não era lida por nenhuma tela.
 */
export const RunHistoryDrawer = ({
  workflowId,
  workflowName,
  open,
  onOpenChange,
  onViewRun,
  runsDemo,
}: RunHistoryDrawerProps) => {
  const { isDemoMode } = useDemo();
  const { activeOrgId } = useActiveOrganization();
  const [runExpandido, setRunExpandido] = useState<string | null>(null);

  const { data: runs = [], isLoading, isError, refetch } = useQuery({
    queryKey: ["workflow-runs", workflowId, isDemoMode],
    queryFn: async (): Promise<RunDoWorkflow[]> => {
      if (isDemoMode) return runsDemo ?? [];
      const { data, error } = await db
        .from("workflow_runs")
        .select("id, status, started_at, completed_at, waiting_until, results")
        .eq("workflow_id", workflowId)
        .order("started_at", { ascending: false })
        .limit(30);
      if (error) throw error;
      return (data ?? []) as unknown as RunDoWorkflow[];
    },
    enabled: open && (isDemoMode || !!activeOrgId),
    staleTime: 10_000,
  });

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:max-w-md overflow-y-auto">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <History className="h-5 w-5 text-primary" /> Histórico de execuções
          </SheetTitle>
          <SheetDescription>{workflowName}</SheetDescription>
        </SheetHeader>

        <div className="mt-4 space-y-2">
          {isLoading ? (
            <div className="space-y-2" aria-busy="true">
              {[0, 1, 2].map((i) => <Skeleton key={i} className="h-16 w-full" />)}
            </div>
          ) : isError ? (
            <DataError message="Não foi possível carregar o histórico." onRetry={() => void refetch()} />
          ) : runs.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nenhuma execução registrada ainda.</p>
          ) : (
            runs.map((run) => {
              const status = STATUS_DO_RUN[run.status] ?? STATUS_DO_RUN.pending;
              const resumo = resumoDoRun(run);
              return (
                <div key={run.id} className="rounded-lg border border-border/50 bg-secondary/20 p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="outline" className={`text-xs gap-1 ${status.classe}`}>
                      {status.icone} {status.label}
                    </Badge>
                    <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {run.started_at
                        ? format(new Date(run.started_at), "dd/MM 'às' HH:mm", { locale: ptBR })
                        : "sem início"}
                      {" · "}
                      {duracao(run)}
                    </span>
                  </div>

                  {run.status === "paused" && run.waiting_until && (
                    <p className="text-[11px] text-warning">
                      Retoma em {format(new Date(run.waiting_until), "dd/MM 'às' HH:mm", { locale: ptBR })}
                    </p>
                  )}

                  {resumo.length > 0 && (
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px]">
                      {resumo.map((item) => (
                        <span key={item.label} className="text-muted-foreground">
                          {item.label}: <span className="text-foreground font-medium">{item.valor}</span>
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="flex flex-wrap gap-2">
                    {onViewRun && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="gap-1 text-xs"
                        onClick={() => onViewRun(run.id)}
                      >
                        <ExternalLink className="h-3 w-3" /> Ver detalhes
                      </Button>
                    )}
                    {!isDemoMode && (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="gap-1 text-xs"
                        aria-expanded={runExpandido === run.id}
                        onClick={() => setRunExpandido((atual) => (atual === run.id ? null : run.id))}
                      >
                        {runExpandido === run.id
                          ? <ChevronDown className="h-3 w-3" />
                          : <ChevronRight className="h-3 w-3" />}
                        Linha do tempo
                      </Button>
                    )}
                  </div>

                  {runExpandido === run.id && (
                    <div className="pt-1">
                      <RunEventsTimeline runId={run.id} ativo />
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
};