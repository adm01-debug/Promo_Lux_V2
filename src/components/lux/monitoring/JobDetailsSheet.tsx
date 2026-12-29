import { useState, useMemo } from "react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { useQuery } from "@tanstack/react-query";
import { db } from "@/integrations/supabase/withOrg";
import { exigirLinhaGravada } from "@/lib/write-guard";
import { baixarRelatorioDoJob } from "@/lib/jobReportCsv";
import { useActiveOrganization } from "@/contexts/active-org-context";
import { supabase } from "@/integrations/supabase/client";
import { gmapsApi } from "@/lib/api/gmaps";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Building2, FileText, CheckCircle2, XCircle, Clock, Download, AlertTriangle, Play, Pause, Trash2, Activity, Zap, Globe, Database, ChevronRight, Info, Search, RotateCcw, Terminal, Filter } from "lucide-react";
import { format, differenceInSeconds, formatDistanceToNow } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import { Input } from "@/components/ui/input";
import { DataError } from "@/components/lux/DataError";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useRealtimeJobDetails } from "@/hooks/useRealtimeJobDetails";
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription 
} from "@/components/ui/dialog";
import type { Tables } from "@/integrations/supabase/types";
import type { LucideIcon } from "lucide-react";

interface JobDetailsSheetProps {
  jobId: string | null;
  /** ID de um `workflow_run`. Quando fornecido (sem jobId), exibe as etapas da execucao do workflow. */
  runId?: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

type ScrapeResultWithCompany = Tables<"scrape_results"> & {
  companies: Tables<"companies"> | null;
};

type JobStage = {
  id: string;
  name: string;
  message?: string | null;
  status: 'pending' | 'running' | 'completed' | 'failed' | 'cancelled' | null;
  started_at?: string | null;
  completed_at?: string | null;
  payload?: unknown;
  error_stack?: string | null;
  icon?: LucideIcon;
};

/**
 * E039: só a busca do Google Maps tem como ser interrompida do lado do serviço
 * (`gmaps-proxy?action=cancel`) e reenfileirada. Nas demais fontes o botão grava
 * direto no banco e não faz sentido oferecer cancelamento.
 */
const ehJobDoGmaps = (job: { source?: string | null; external_id?: string | null } | null | undefined): boolean =>
  !!job && (job.source ?? "gmaps").toLowerCase() === "gmaps" && !!job.external_id;

export const JobDetailsSheet = ({ jobId, runId, open, onOpenChange }: JobDetailsSheetProps) => {
  const { toast } = useToast();
  const { activeOrgId } = useActiveOrganization();
  const [confirmandoExclusao, setConfirmandoExclusao] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [selectedStep, setSelectedStep] = useState<JobStage | null>(null);

  // Enable realtime updates
  useRealtimeJobDetails(jobId);

  const { data: job, refetch: refetchJob } = useQuery({
    queryKey: ["scrape-job", jobId, activeOrgId],
    queryFn: async () => {
      if (!jobId) return null;
      const { data, error } = await db.from("scrape_jobs").select("*").eq("id", jobId).single();
      if (error) throw error;
      return data;
    },
    enabled: !!jobId && open && !!activeOrgId,
  });

  // E039 / A-087: quando a busca roda no Google Maps, gravar o status aqui só
  // mudava a tela — a coleta continuava rodando lá. Para essa fonte quem manda
  // parar (e reenfileirar) é o próprio serviço de busca.
  const ehGmaps = ehJobDoGmaps(job);

    // Cabecalho alternativo para runs de workflow (sem scrape_job associado)
    const { data: workflowRun } = useQuery({
      queryKey: ["workflow-run", runId, activeOrgId],
    queryFn: async () => {
        if (!runId || !!jobId) return null;
      const { data, error } = await db
          .from("workflow_runs")
          .select("*, workflows(name)")
          .eq("id", runId)
          .maybeSingle();
      if (error) throw error;
        return data;
      },
      enabled: !!runId && !jobId && open && !!activeOrgId,
    });

    const {
    data: steps = [],
    isLoading: stepsLoading,
    error: stepsError,
    refetch: refetchSteps,
  } = useQuery({
      queryKey: ["automation-steps", jobId, runId, activeOrgId],
      queryFn: async () => {
        if (!jobId && !runId) return [];
        let q = db.from("automation_steps").select("*");
        if (runId) {
          // Steps de workflow: busca por run_id; inclui tambem steps com job_id do run
          q = q.eq("run_id", runId);
        } else if (jobId) {
          q = q.eq("job_id", jobId);
        }
        const { data, error } = await q.order("created_at", { ascending: true });
        if (error) throw error;
      return data || [];
    },
      enabled: (!!jobId || !!runId) && open && !!activeOrgId,
  });

  const {
    data: results,
    isLoading: resultsLoading,
    error: resultsError,
    refetch: refetchResults,
  } = useQuery({
    queryKey: ["scrape-results", jobId, activeOrgId],
    queryFn: async () => {
      if (!jobId) return [];
      const { data, error } = await db
        .from("scrape_results")
        .select("*, companies(*)")
        .eq("job_id", jobId)
        .order('created_at', { ascending: false })
        .limit(100);
      if (error) throw error;
      return data || [];
    },
    enabled: !!jobId && open && !!activeOrgId,
  });

  const exportCSV = () => {
    if (!results || results.length === 0 || !jobId) return;
    baixarRelatorioDoJob(
      {
        id: jobId,
        name: job?.name,
        status: job?.status,
        created_at: job?.created_at,
        started_at: job?.started_at,
        completed_at: job?.completed_at,
      },
      steps,
      results as ScrapeResultWithCompany[],
    );
    toast({
      title: "Relatório Gerado",
      description: "O relatório completo foi exportado em CSV.",
    });
  };

  const handleAction = async (action: 'cancel' | 'retry' | 'delete') => {
    if (!jobId) return;
    try {
      const mensagem = `Sem permissão para ${action === 'delete' ? 'excluir' : 'alterar'} esta execução.`;
      if (action === 'cancel' && ehGmaps) {
        await gmapsApi.cancelJob(jobId);
        refetchJob();
        toast({ title: "Busca cancelada", description: "A coleta no Google Maps foi interrompida." });
        return;
      }
      if (action === 'cancel') {
        const { data, error } = await db
          .from("scrape_jobs")
          // A-093: cancelar marca `cancelled` (valor do enum `scrape_job_status`).
          // Antes gravava `failed`, o que contava cancelamento como falha nos
          // indicadores de erro do painel.
          .update({ status: 'cancelled', error_message: 'Cancelado pelo usuário' })
          .eq("id", jobId)
          .select("id");
        if (error) throw error;
        exigirLinhaGravada(data, mensagem);
      } else if (action === 'retry' && ehGmaps) {
        // E039: reenfileirar é o que faz a busca realmente rodar de novo; só
        // devolver o status para `pending` deixava o job parado na tela.
        const { data: sessao } = await supabase.auth.getUser();
        const { error } = await db.from("scrape_queue").insert({
          organization_id: job!.organization_id,
          payload: {
            query: (job as { name?: string }).name ?? "",
            config: job?.config ?? {},
          },
          scrape_job_id: jobId,
          source: "gmaps",
          user_id: sessao.user?.id ?? job!.user_id,
        });
        if (error) throw error;
        const { data, error: erroStatus } = await db
          .from("scrape_jobs")
          .update({ status: 'pending', error_message: null, started_at: null, completed_at: null })
          .eq("id", jobId)
          .select("id");
        if (erroStatus) throw erroStatus;
        exigirLinhaGravada(data, mensagem);
      } else if (action === 'retry') {
        const { data, error } = await db
          .from("scrape_jobs")
          .update({ status: 'pending', error_message: null, started_at: null, completed_at: null })
          .eq("id", jobId)
          .select("id");
        if (error) throw error;
        exigirLinhaGravada(data, mensagem);
      } else if (action === 'delete') {
        const { data, error } = await db.from("scrape_jobs").delete().eq("id", jobId).select("id");
        if (error) throw error;
        exigirLinhaGravada(data, mensagem);
        onOpenChange(false);
      }
      refetchJob();
      toast({ title: "Sucesso", description: `Ação ${action} executada.` });
    } catch (error) {
      toast({
        title: "Erro",
        description: error instanceof Error ? error.message : "Falha ao executar ação.",
        variant: "destructive",
      });
    }
  };

  const handleRetryStep = async (stepId: string) => {
    try {
      // Garantir isolamento multi-tenant enviando o organization_id (obtido do job ou do contexto)
      const { error } = await supabase.functions.invoke('workflow-engine?action=retry-step', {
        body: { 
          step_id: stepId,
          job_id: jobId,
          organization_id: job?.organization_id 
        }
      });
      if (error) throw error;
      toast({ title: "Sucesso", description: "Etapa reiniciada com sucesso." });
    } catch (error) {
      console.error("Retry step error:", error);
      toast({ title: "Erro", description: "Falha ao reiniciar etapa.", variant: "destructive" });
    }
  };

  const config = (job?.config ?? {}) as { depth?: number; keywords?: string[]; radius?: number };
  const progress = job?.results_count && config?.depth 
    ? Math.min(Math.round((job.results_count / (config.depth * 20)) * 100), 100) 
    : 0;

  const calculateDuration = () => {
    if (!job?.started_at) return "0s";
    const end = job.completed_at ? new Date(job.completed_at) : new Date();
    const diff = differenceInSeconds(end, new Date(job.started_at));
    if (diff < 60) return `${diff}s`;
    return `${Math.floor(diff / 60)}m ${diff % 60}s`;
  };

  const filteredSteps = useMemo(() => {
    return steps.filter(step => {
      const searchLower = searchTerm.toLowerCase();
      const matchesSearch = 
        step.name.toLowerCase().includes(searchLower) || 
        (step.message?.toLowerCase() || "").includes(searchLower) ||
        (step.error_stack?.toLowerCase() || "").includes(searchLower) ||
        (JSON.stringify(step.payload || {}).toLowerCase().includes(searchLower));
        
      const matchesStatus = statusFilter === "all" || step.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [steps, searchTerm, statusFilter]);

  const getStepIcon = (name: string) => {
    const n = name.toLowerCase();
    if (n.includes('inicialização')) return Play;
    if (n.includes('busca')) return Globe;
    if (n.includes('processamento') || n.includes('enriquecimento')) return Database;
    if (n.includes('qualificação') || n.includes('ipc')) return Zap;
    if (n.includes('finalização')) return CheckCircle2;
    return Activity;
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="sm:max-w-2xl w-full flex flex-col h-full bg-background/95 backdrop-blur-xl border-l border-border/50 p-0 overflow-hidden">
        <div className="p-6 shrink-0 border-b border-border/50 bg-secondary/10">
          <SheetHeader>
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className={cn(
                  "h-10 w-10 rounded-xl flex items-center justify-center border",
                  job?.status === 'completed' ? "bg-success/10 border-success/30 text-success" :
                  job?.status === 'failed' ? "bg-destructive/10 border-destructive/30 text-destructive" :
                  "bg-primary/10 border-primary/30 text-primary animate-pulse"
                )}>
                  {job?.status === 'completed' ? <CheckCircle2 className="h-6 w-6" /> :
                   job?.status === 'failed' ? <XCircle className="h-6 w-6" /> :
                   <Clock className="h-6 w-6" />}
                </div>
                <div>
                  <SheetTitle className="text-xl">
                    {job?.name || (workflowRun?.workflows as { name?: string } | null)?.name || "Detalhes da Execução"}
                  </SheetTitle>
                  <SheetDescription className="flex items-center gap-2 mt-0.5">
                    <Badge variant="outline" className="font-mono text-[10px] py-0">
                      {(job?.id ?? runId ?? "").slice(0, 8)}
                    </Badge>
                    <span className="text-[10px] opacity-60">
                      Iniciado há {(job?.created_at ?? workflowRun?.started_at) ? formatDistanceToNow(new Date((job?.created_at ?? workflowRun?.started_at) as string), { locale: ptBR, addSuffix: true }) : '-'}
                    </span>
                  </SheetDescription>
                </div>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="icon" className="h-9 w-9 rounded-full" onClick={() => window.print()} title="Imprimir / Exportar PDF" aria-label="Imprimir ou exportar PDF">
                  <FileText className="h-4 w-4" />
                </Button>
                <Button variant="outline" size="icon" className="h-9 w-9 rounded-full" onClick={exportCSV} disabled={!results?.length} title="Exportar CSV" aria-label="Exportar CSV">
                  <Download className="h-4 w-4" />
                </Button>
                <Button
                  aria-label="Excluir execução"
                  variant="ghost"
                  size="icon"
                  className="h-9 w-9 rounded-full text-destructive hover:bg-destructive/10"
                  title="Excluir execução"
                  // A-094: o delete é hard delete e o ícone fica colado nos de imprimir
                  // e exportar — um clique errado apagava a coleta sem pergunta.
                  // AlertDialog local, e não useConfirmarAcao: aquele hook exige o
                  // ConfirmProvider na árvore e derrubaria qualquer render fora dela.
                  onClick={() => setConfirmandoExclusao(true)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>

                <AlertDialog open={confirmandoExclusao} onOpenChange={setConfirmandoExclusao}>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Excluir esta execução?</AlertDialogTitle>
                      <AlertDialogDescription>
                        A execução &quot;{job?.name || (job?.id ?? "").slice(0, 8) || "selecionada"}&quot; e o
                        histórico dela são apagados em definitivo. Não há como recuperar.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancelar</AlertDialogCancel>
                      <AlertDialogAction
                        onClick={() => handleAction('delete')}
                        className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                      >
                        Excluir em definitivo
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </div>
          </SheetHeader>
        </div>

        <Tabs defaultValue="overview" className="flex-1 flex flex-col overflow-hidden">
          <div className="px-6 border-b border-border/50 bg-secondary/5 flex items-center justify-between">
            <TabsList className="bg-transparent h-12 justify-start gap-6 p-0">
              <TabsTrigger value="overview" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full px-0 text-sm gap-2">
                <Activity className="h-4 w-4" /> Visão Geral
              </TabsTrigger>
              <TabsTrigger value="leads" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full px-0 text-sm gap-2">
                <Building2 className="h-4 w-4" /> Leads ({job?.results_count || 0})
              </TabsTrigger>
              <TabsTrigger value="config" className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-primary rounded-none h-full px-0 text-sm gap-2">
                <FileText className="h-4 w-4" /> Configuração
              </TabsTrigger>
            </TabsList>
            {job?.status === 'running' && (
              <div className="flex items-center gap-1.5 px-2 py-1 rounded-full bg-primary/10 border border-primary/20 animate-pulse">
                <div className="h-1.5 w-1.5 rounded-full bg-primary" />
                <span className="text-[10px] font-medium text-primary uppercase tracking-wider">Live</span>
              </div>
            )}
          </div>

          <ScrollArea className="flex-1">
            <div className="p-6 space-y-8">
              <TabsContent value="overview" className="mt-0 space-y-8 animate-in fade-in slide-in-from-bottom-2">
                {/* Status Cards */}
                <div className="grid grid-cols-3 gap-4">
                  <div className="p-4 rounded-2xl bg-secondary/20 border border-border/50 flex flex-col gap-1">
                    <span className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">Status Atual</span>
                    <div className="flex items-center gap-2">
                      <div className={cn("h-2 w-2 rounded-full", 
                        job?.status === 'completed' ? "bg-success" : 
                        job?.status === 'failed' ? "bg-destructive" : "bg-primary animate-pulse"
                      )} />
                      <span className="font-semibold capitalize">{job?.status}</span>
                    </div>
                  </div>
                  <div className="p-4 rounded-2xl bg-secondary/20 border border-border/50 flex flex-col gap-1">
                    <span className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">Duração</span>
                    <span className="font-semibold">{calculateDuration()}</span>
                  </div>
                  <div className="p-4 rounded-2xl bg-secondary/20 border border-border/50 flex flex-col gap-1">
                    <span className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">Métrica IPC</span>
                    <span className="font-semibold">{Math.round((results?.filter((r) => ((r as ScrapeResultWithCompany).companies?.ipc_score || 0) > 70).length || 0) / (results?.length || 1) * 100)}% qualificados</span>
                  </div>
                </div>

                {/* Progress Bar */}
                {(job?.status === 'running' || job?.status === 'working') && (
                  <div className="space-y-3 p-5 rounded-2xl bg-primary/5 border border-primary/20">
                    <div className="flex justify-between items-end">
                      <div className="space-y-1">
                        <p className="text-sm font-semibold">Executando Extração...</p>
                        <p className="text-xs text-muted-foreground">Isso pode levar alguns minutos dependendo da profundidade.</p>
                      </div>
                      <span className="text-lg font-bold text-primary">{progress}%</span>
                    </div>
                    <Progress value={progress} className="h-2 bg-primary/10" />
                  </div>
                )}

                {/* Timeline & Filters */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4 text-primary" />
                      <h3 className="font-bold text-sm tracking-tight uppercase">Etapas de Execução</h3>
                    </div>
                    <div className="flex items-center gap-2 max-w-[300px]">
                      <div className="relative flex-1">
                        <Search className="absolute left-2 top-1/2 -translate-y-1/2 h-3 w-3 text-muted-foreground" />
                        <Input 
                          placeholder="Buscar etapa..." 
                          value={searchTerm}
                          onChange={(e) => setSearchTerm(e.target.value)}
                          className="h-8 pl-7 text-xs bg-secondary/10 border-none"
                        />
                      </div>
                      <select 
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        className="h-8 bg-secondary/10 border-none text-[10px] rounded-md px-2 outline-none cursor-pointer"
                      >
                        <option value="all">Todos</option>
                        <option value="running">Executando</option>
                        <option value="completed">Sucesso</option>
                        <option value="failed">Erro</option>
                      </select>
                    </div>
                  </div>

                  <div className="relative space-y-6 before:absolute before:inset-0 before:ml-[1.125rem] before:-translate-x-px before:h-full before:w-0.5 before:bg-gradient-to-b before:from-primary/50 before:via-border before:to-transparent">
                    <AnimatePresence mode="popLayout">
                      {filteredSteps.map((step) => {
                        const Icon = getStepIcon(step.name);
                        return (
                          <motion.div 
                            key={step.id} 
                            layout
                            initial={{ opacity: 0, x: -10 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            className="relative flex items-start gap-4"
                          >
                            <div className={cn(
                              "mt-1.5 h-[2.25rem] w-[2.25rem] rounded-full border-4 border-background flex items-center justify-center shrink-0 z-10 transition-all duration-500",
                              step.status === 'completed' ? "bg-success text-white scale-110 shadow-lg shadow-success/20" :
                              step.status === 'running' ? "bg-primary text-white animate-pulse" :
                              step.status === 'failed' ? "bg-destructive text-white" :
                              "bg-secondary text-muted-foreground"
                            )}>
                              <Icon className="h-4 w-4" />
                            </div>
                            <div className="flex-1 pt-1 space-y-1">
                              <div className="flex items-center justify-between">
                                <h4 className={cn("text-sm font-bold", step.status === 'pending' && "text-muted-foreground")}>
                                  {step.name}
                                </h4>
                                <div className="flex items-center gap-2">
                                  {step.started_at && (
                                    <span className="text-[10px] font-mono opacity-50">
                                      {format(new Date(step.started_at), "HH:mm:ss")}
                                    </span>
                                  )}
                                  <Badge variant={step.status === 'completed' ? "default" : step.status === 'failed' ? "destructive" : "outline"} className="text-[9px] py-0 px-1 capitalize">
                                    {step.status}
                                  </Badge>
                                </div>
                              </div>
                              <p className="text-xs text-muted-foreground leading-relaxed">
                                {step.message}
                              </p>
                              
                              <div className="flex items-center gap-2 mt-2">
                                <Button 
                                  variant="ghost" 
                                  size="sm" 
                                  className="h-7 text-[10px] gap-1 px-2 hover:bg-primary/10 hover:text-primary"
                                  onClick={() => setSelectedStep(step)}
                                >
                                  <Terminal className="h-3 w-3" /> Logs & Payload
                                </Button>
                                {step.status === 'failed' && (
                                  <Button 
                                    variant="outline" 
                                    size="sm" 
                                    className="h-7 text-[10px] gap-1 px-2 border-warning/30 text-warning hover:bg-warning/10"
                                    onClick={() => handleRetryStep(step.id)}
                                  >
                                    <RotateCcw className="h-3 w-3" /> Tentar Novamente
                                  </Button>
                                )}
                              </div>

                              {step.error_stack && (
                                <div className="mt-2 p-3 rounded-xl bg-destructive/10 border border-destructive/20 flex items-start gap-2">
                                  <AlertTriangle className="h-3 w-3 text-destructive shrink-0 mt-0.5" />
                                  <p className="text-[10px] font-mono text-destructive leading-tight break-all line-clamp-2">
                                    {step.error_stack}
                                  </p>
                                </div>
                              )}
                            </div>
                          </motion.div>
                        );
                      })}
                    </AnimatePresence>

                    {stepsError && (
                      <DataError
                        message={`Falha ao carregar as etapas: ${(stepsError as Error).message}`}
                        onRetry={() => refetchSteps()}
                      />
                    )}

                    {!stepsError && filteredSteps.length === 0 && !stepsLoading && (
                      <div className="py-10 text-center text-muted-foreground">
                        <Filter className="h-8 w-8 mx-auto mb-2 opacity-20" />
                        <p className="text-xs">Nenhuma etapa encontrada com os filtros atuais.</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Bottom Actions */}
                <div className="flex gap-3 pt-4">
                  {job?.status === 'failed' && (
                    <Button className="flex-1 h-12 rounded-2xl gap-2 shadow-lg shadow-primary/20" onClick={() => handleAction('retry')}>
                      <Play className="h-4 w-4" /> Tentar Novamente (Geral)
                    </Button>
                  )}
                  {/* E039: sem reenfileiramento pela fila, interromper só mudaria a
                      tela e a coleta seguiria no serviço — o botão não aparece. */}
                  {ehGmaps && (job?.status === 'running' || job?.status === 'working' || job?.status === 'pending') && (
                    <Button variant="outline" className="flex-1 h-12 rounded-2xl gap-2 border-destructive/30 text-destructive hover:bg-destructive/10 hover:border-destructive/50" onClick={() => handleAction('cancel')}>
                      <Pause className="h-4 w-4" /> Interromper
                    </Button>
                  )}
                </div>
              </TabsContent>

              <TabsContent value="leads" className="mt-0 space-y-4 animate-in fade-in slide-in-from-bottom-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Building2 className="h-4 w-4 text-primary" />
                    <h3 className="font-bold text-sm tracking-tight uppercase">Empresas Processadas</h3>
                  </div>
                  <Badge variant="secondary">{results?.length || 0} de {job?.results_count || 0}</Badge>
                </div>

                <div className="space-y-3">
                  {resultsError ? (
                    <DataError
                      message={`Falha ao carregar os leads: ${(resultsError as Error).message}`}
                      onRetry={() => refetchResults()}
                    />
                  ) : resultsLoading ? (
                    Array.from({ length: 5 }).map((_, i) => (
                      <div key={i} className="h-20 w-full bg-secondary/10 rounded-2xl animate-pulse" />
                    ))
                  ) : results && results.length > 0 ? (
                    (results as ScrapeResultWithCompany[]).map((res) => (
                      <motion.div 
                        key={res.id} 
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="p-4 rounded-2xl border border-border/50 bg-secondary/5 flex items-center justify-between group hover:border-primary/40 hover:bg-secondary/10 transition-all cursor-default"
                      >
                        <div className="flex items-center gap-4">
                          <div className="h-10 w-10 rounded-xl bg-secondary/80 flex items-center justify-center border border-border/50 group-hover:border-primary/20">
                            <Building2 className="h-5 w-5 text-primary/70" />
                          </div>
                          <div>
                            <p className="text-sm font-bold group-hover:text-primary transition-colors">{res.companies?.name || "Empresa Desconhecida"}</p>
                            <p className="text-[10px] text-muted-foreground flex items-center gap-2">
                              {res.companies?.sector || "Sem setor"}
                              <span className="opacity-30">•</span>
                              {res.companies?.location?.split(',')[0] || "Sem local"}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <div className="text-right">
                            <p className="text-[10px] text-muted-foreground uppercase font-bold">IPC</p>
                            <p className={cn(
                              "text-sm font-black",
                              (res.companies?.ipc_score || 0) > 70 ? "text-success" : 
                              (res.companies?.ipc_score || 0) > 40 ? "text-warning" : "text-muted-foreground"
                            )}>
                              {res.companies?.ipc_score || 0}
                            </p>
                          </div>
                          <ChevronRight className="h-4 w-4 text-muted-foreground opacity-20 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all" />
                        </div>
                      </motion.div>
                    ))
                  ) : (
                    <div className="flex flex-col items-center justify-center py-16 text-muted-foreground bg-secondary/5 rounded-3xl border border-dashed border-border/50">
                      <Building2 className="h-12 w-12 mb-4 opacity-10" />
                      <p className="text-sm font-medium">Nenhum resultado processado ainda.</p>
                      <p className="text-xs opacity-60">As empresas aparecerão conforme a extração avança.</p>
                    </div>
                  )}
                </div>
              </TabsContent>

              <TabsContent value="config" className="mt-0 space-y-6 animate-in fade-in slide-in-from-bottom-2">
                <div className="flex items-center gap-2">
                  <Info className="h-4 w-4 text-primary" />
                  <h3 className="font-bold text-sm tracking-tight uppercase">Parâmetros da Tarefa</h3>
                </div>

                <div className="grid gap-6">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-[10px] text-muted-foreground uppercase font-bold">Fonte</label>
                      <p className="text-sm font-medium capitalize">{job?.source || 'Google Maps'}</p>
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] text-muted-foreground uppercase font-bold">Sync Automático</label>
                      <Badge variant="outline">{job?.auto_sync ? 'Ativado' : 'Desativado'}</Badge>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[10px] text-muted-foreground uppercase font-bold">Palavras-chave</label>
                    <div className="flex flex-wrap gap-2">
                      {config?.keywords?.map((k: string) => (
                        <Badge key={k} variant="secondary" className="bg-secondary/30">{k}</Badge>
                      )) || <span className="text-sm opacity-50">Nenhuma definida</span>}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-[10px] text-muted-foreground uppercase font-bold">Raio de Busca</label>
                      <p className="text-sm font-medium">{(config?.radius || 0) / 1000} km</p>
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] text-muted-foreground uppercase font-bold">Profundidade</label>
                      <p className="text-sm font-medium">{config?.depth || 1} {config?.depth === 1 ? 'nível' : 'níveis'}</p>
                    </div>
                  </div>

                  <div className="space-y-2 pt-4 border-t border-border/50">
                    <label className="text-[10px] text-muted-foreground uppercase font-bold">Metadados Técnicos</label>
                    <pre className="p-4 rounded-xl bg-black/40 text-[10px] font-mono text-primary/80 overflow-x-auto border border-white/5">
                      {JSON.stringify(config, null, 2)}
                    </pre>
                  </div>
                </div>
              </TabsContent>
            </div>
          </ScrollArea>
        </Tabs>

        {/* Log Viewer Dialog */}
        <Dialog open={!!selectedStep} onOpenChange={() => setSelectedStep(null)}>
          <DialogContent className="sm:max-w-2xl bg-background/95 backdrop-blur-xl border border-border/50 max-h-[80vh] flex flex-col">
            <DialogHeader>
              <div className="flex items-center gap-3">
                <div className={cn(
                  "h-8 w-8 rounded-lg flex items-center justify-center border",
                  selectedStep?.status === 'completed' ? "bg-success/10 border-success/30 text-success" :
                  selectedStep?.status === 'failed' ? "bg-destructive/10 border-destructive/30 text-destructive" :
                  "bg-primary/10 border-primary/30 text-primary"
                )}>
                  <Terminal className="h-4 w-4" />
                </div>
                <div>
                  <DialogTitle>Logs: {selectedStep?.name}</DialogTitle>
                  <DialogDescription>
                    Detalhes técnicos, payloads e erros da etapa.
                  </DialogDescription>
                </div>
              </div>
            </DialogHeader>
            <ScrollArea className="flex-1 mt-4">
              <div className="space-y-6 p-1">
                <div className="space-y-2">
                  <h4 className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">Mensagem</h4>
                  <p className="text-sm bg-secondary/20 p-4 rounded-xl border border-border/50">
                    {selectedStep?.message || "Sem mensagem detalhada."}
                  </p>
                </div>

                {selectedStep?.payload != null && (
                  <div className="space-y-2">
                    <h4 className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">Payload (JSON)</h4>
                    <pre className="p-4 rounded-xl bg-black/40 text-[11px] font-mono text-primary/90 border border-white/5 overflow-x-auto">
                      {JSON.stringify(selectedStep.payload, null, 2)}
                    </pre>
                  </div>
                )}

                {selectedStep?.error_stack && (
                  <div className="space-y-2">
                    <h4 className="text-[10px] text-destructive uppercase font-bold tracking-wider">Stack Trace</h4>
                    <pre className="p-4 rounded-xl bg-destructive/5 text-[10px] font-mono text-destructive/80 border border-destructive/20 overflow-x-auto">
                      {selectedStep.error_stack}
                    </pre>
                  </div>
                )}
              </div>
            </ScrollArea>
          </DialogContent>
        </Dialog>
      </SheetContent>
    </Sheet>
  );
};
