import { useMemo } from "react";
import { useConfirmarAcao } from "@/hooks/useConfirmarAcao";
import { useScrapeQueue, useDeadLetterQueue, useReplayDeadLetter, useReplayDeadLetterBatch, usePurgeDeadLetter } from "@/hooks/useScrapeQueue";
import { useScrapeQueueJobs } from "@/hooks/useScrapeQueueJobs";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DataError } from "@/components/lux/DataError";
import { useConfirmarAcao } from "@/hooks/useConfirmarAcao";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  ListChecks,
  Loader2,
  Clock,
  CheckCircle2,
  Skull,
  RotateCcw,
  AlertTriangle,
  Trash2,
  Database,
} from "lucide-react";
import type { ScrapeQueueItem } from "@/hooks/useScrapeQueue";

/** Quantas tarefas da fila a tela lista por vez. */
const VISIBLE_LIMIT = 50;

/**
 * Rótulo PT-BR do estado do job de raspagem ligado à tarefa (etapa 269). O
 * `status` de `scrape_jobs` é texto livre no banco (achado G20-2), então o
 * valor desconhecido cai no próprio texto em vez de sumir da tela.
 */
const jobStatusLabel: Record<string, string> = {
  pending: "aguardando",
  running: "coletando",
  working: "coletando",
  completed: "coletada",
  ok: "coletada",
  failed: "falhou",
  error: "falhou",
};

const statusMeta: Record<ScrapeQueueItem["status"], { label: string; className: string; icon: React.ReactNode }> = {
  queued: { label: "Na fila", className: "bg-primary/15 text-primary border-primary/30", icon: <Clock className="h-3 w-3" /> },
  processing: { label: "Processando", className: "bg-warning/15 text-warning border-warning/30", icon: <Loader2 className="h-3 w-3 animate-spin" /> },
  succeeded: { label: "Concluída", className: "bg-success/15 text-success border-success/30", icon: <CheckCircle2 className="h-3 w-3" /> },
  dead: { label: "Dead-letter", className: "bg-destructive/15 text-destructive border-destructive/30", icon: <Skull className="h-3 w-3" /> },
};

export function ScrapeQueuePanel() {
  const confirmarAcao = useConfirmarAcao();
  const { data: queue, isLoading, isError: queueError, refetch: refetchQueue } = useScrapeQueue();
  const { data: dlq, isError: dlqError, refetch: refetchDlq } = useDeadLetterQueue();
  // Etapa 269: progresso real (estado + resultados) de cada tarefa visível.
  const visible = useMemo(() => (queue ?? []).slice(0, VISIBLE_LIMIT), [queue]);
  const jobIds = useMemo(
    () => visible.map((q) => q.scrape_job_id).filter((id): id is string => !!id),
    [visible],
  );
  const { byId: jobs, isLoading: jobsLoading, isError: jobsError } = useScrapeQueueJobs(jobIds);
  const replay = useReplayDeadLetter();
  const replayBatch = useReplayDeadLetterBatch();
  const purge = usePurgeDeadLetter();
  const confirmarAcao = useConfirmarAcao();

  const counts = useMemo(() => {
    const c = { queued: 0, processing: 0, succeeded: 0, dead: 0 };
    (queue ?? []).forEach((q) => { c[q.status]++; });
    return c;
  }, [queue]);

  const pendingDlq = (dlq ?? []).filter((d) => !d.replayed_at);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold flex items-center gap-2">
          <ListChecks className="h-5 w-5 text-primary" />
          Fila de Scraping
        </h2>
        <p className="text-sm text-muted-foreground">
          Retentativas com backoff exponencial · falhas definitivas vão para a dead-letter queue
        </p>
      </div>

      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        <Kpi title="Na fila" value={counts.queued} icon={<Clock className="h-4 w-4 text-primary" />} />
        <Kpi title="Processando" value={counts.processing} icon={<Loader2 className="h-4 w-4 text-warning" />} />
        <Kpi title="Concluídas" value={counts.succeeded} icon={<CheckCircle2 className="h-4 w-4 text-success" />} />
        <Kpi title="Dead-letter" value={pendingDlq.length} icon={<Skull className="h-4 w-4 text-destructive" />} />
      </div>

      {/* Fila ativa */}
      <Card className="glass">
        <CardHeader>
          <CardTitle className="text-base">Tarefas na Fila</CardTitle>
          <CardDescription>Próxima execução, tentativas e último erro.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          {isLoading && <p className="text-sm text-muted-foreground py-4 text-center">Carregando…</p>}
          {/* A consulta lança no erro, então sem este ramo `queue` fica indefinida e a tela diria "fila vazia" com o banco fora do ar. */}
          {queueError && (
            <DataError
              message="Falha ao carregar a fila de scraping."
              onRetry={() => refetchQueue()}
            />
          )}
          {!isLoading && !queueError && (queue ?? []).length === 0 && (
            <p className="text-sm text-muted-foreground py-6 text-center">Nenhuma tarefa na fila.</p>
          )}
          {!isLoading && (queue ?? []).length > VISIBLE_LIMIT && (
            <p className="text-[11px] text-muted-foreground">
              Exibindo {VISIBLE_LIMIT} de {(queue ?? []).length} tarefas carregadas.
            </p>
          )}
          {jobsError && (
            <p className="text-[11px] text-warning flex items-center gap-1">
              <AlertTriangle className="h-3 w-3 shrink-0" />
              Não foi possível carregar o progresso das raspagens. Estado da fila abaixo continua válido.
            </p>
          )}
          {visible.map((q) => {
            const meta = statusMeta[q.status];
            const job = q.scrape_job_id ? jobs.get(q.scrape_job_id) : undefined;
            return (
              <div key={q.id} className="flex items-start gap-3 rounded-lg border border-border/40 p-3 bg-secondary/10">
                <Badge variant="outline" className={cn("gap-1 shrink-0", meta.className)}>
                  {meta.icon}{meta.label}
                </Badge>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium truncate">
                      {(q.payload?.name as string) || q.source}
                    </span>
                    <span className="text-xs text-muted-foreground whitespace-nowrap">
                      {q.attempts}/{q.max_attempts} tentativas
                    </span>
                  </div>
                  <div className="text-xs text-muted-foreground flex flex-wrap items-center gap-x-3">
                    <span>Próxima: {format(new Date(q.next_run_at), "dd MMM HH:mm:ss", { locale: ptBR })}</span>
                    {q.locked_by && <span className="font-mono opacity-60">{q.locked_by}</span>}
                  </div>
                  {/* Etapa 269: progresso da raspagem em si, não só da entrega. */}
                  {q.scrape_job_id && (
                    <div className="text-[11px] mt-1 flex flex-wrap items-center gap-x-2">
                      {jobsLoading && !job ? (
                        <span className="text-muted-foreground">Carregando progresso…</span>
                      ) : job ? (
                        <>
                          <span className="text-muted-foreground flex items-center gap-1">
                            <Database className="h-3 w-3 shrink-0" />
                            Raspagem {jobStatusLabel[job.status] ?? job.status} ·{" "}
                            <span className="font-mono text-foreground/80">{job.results_count}</span>{" "}
                            resultado{job.results_count === 1 ? "" : "s"}
                          </span>
                          {(job.status === "completed" || job.status === "ok") && job.results_count === 0 && (
                            <span className="text-warning flex items-center gap-1">
                              <AlertTriangle className="h-3 w-3 shrink-0" />
                              concluída sem resultados
                            </span>
                          )}
                        </>
                      ) : (
                        <span className="text-muted-foreground">Raspagem não encontrada nesta organização.</span>
                      )}
                    </div>
                  )}
                  {q.last_error && (
                    <p className="text-[11px] text-destructive/80 font-mono truncate mt-1 flex items-center gap-1">
                      <AlertTriangle className="h-3 w-3 shrink-0" />{q.last_error}
                    </p>
                  )}
                  {!q.last_error && job?.error_message && (
                    <p className="text-[11px] text-destructive/80 truncate mt-1 flex items-center gap-1">
                      <AlertTriangle className="h-3 w-3 shrink-0" />{job.error_message}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>

      {/* Dead-letter queue */}
      <Card className="glass border-destructive/20">
        <CardHeader>
          <div className="flex items-start justify-between gap-3 flex-wrap">
            <div>
              <CardTitle className="text-base flex items-center gap-2">
                <Skull className="h-4 w-4 text-destructive" />
                Dead-Letter Queue
              </CardTitle>
              <CardDescription>Falhas definitivas após esgotar as tentativas. Reprocesse quando resolver a causa. Itens reprocessados são expurgados automaticamente após 30 dias (90 dias para os nunca reprocessados).</CardDescription>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Button
                size="sm"
                variant="outline"
                className="gap-1.5 h-8"
                disabled={pendingDlq.length === 0 || replayBatch.isPending}
                onClick={() => replayBatch.mutate(undefined)}
              >
                <RotateCcw className={cn("h-3.5 w-3.5", replayBatch.isPending && "animate-spin")} />
                Reprocessar todas ({pendingDlq.length})
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="gap-1.5 h-8 text-muted-foreground hover:text-destructive"
                disabled={purge.isPending}
                onClick={() => void confirmarAcao(
                  {
                    titulo: "Expurgar a fila de falhas agora?",
                    descricao: `As ${pendingDlq.length} falhas definitivas somem sem serem reprocessadas, sem volta.`,
                    rotulo: "Expurgar agora",
                  },
                  () => purge.mutate(),
                )}
              >
                <Trash2 className={cn("h-3.5 w-3.5", purge.isPending && "animate-pulse")} />
                Expurgar agora
              </Button>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-2">
          {dlqError && (
            <DataError
              message="Falha ao carregar a dead-letter queue."
              onRetry={() => refetchDlq()}
            />
          )}
          {!dlqError && (dlq ?? []).length === 0 && (
            <p className="text-sm text-muted-foreground py-6 text-center">Nenhuma falha definitiva. 🎉</p>
          )}
          {(dlq ?? []).slice(0, 50).map((d) => (
            <div key={d.id} className="flex items-start gap-3 rounded-lg border border-destructive/20 p-3 bg-destructive/5">
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium truncate">
                    {(d.payload?.name as string) || d.source}
                  </span>
                  <span className="text-xs text-muted-foreground whitespace-nowrap">
                    {d.attempts} tentativas · {format(new Date(d.failed_at), "dd MMM HH:mm", { locale: ptBR })}
                  </span>
                </div>
                {d.last_error && (
                  <p className="text-[11px] text-destructive/80 font-mono truncate mt-1">{d.last_error}</p>
                )}
                {d.replayed_at && (
                  <p className="text-[11px] text-success mt-1">Reprocessada em {format(new Date(d.replayed_at), "dd MMM HH:mm", { locale: ptBR })}</p>
                )}
              </div>
              <Button
                size="sm"
                variant="outline"
                className="shrink-0 gap-1.5 h-8"
                disabled={!!d.replayed_at || replay.isPending}
                onClick={() => replay.mutate(d.id)}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reprocessar
              </Button>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}

function Kpi({ title, value, icon }: { title: string; value: number; icon: React.ReactNode }) {
  return (
    <Card className="glass shadow-sm">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        {icon}
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
      </CardContent>
    </Card>
  );
}
