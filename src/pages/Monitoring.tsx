import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { db, getActiveOrgId } from "@/integrations/supabase/withOrg";
import { useActiveOrganization } from "@/contexts/active-org-context";
import { History, Terminal, CheckCircle2, XCircle, Clock, Search, Filter, ExternalLink, ShieldCheck, Calendar, Building2, RefreshCw, MoreVertical, Download, Bell, Mail, Settings2, Database, AlertTriangle, LogIn } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { format, subDays, differenceInSeconds } from "date-fns";
import { ptBR } from "date-fns/locale";
import { motion } from "framer-motion";
import { JobDetailsSheet } from "@/components/lux/monitoring/JobDetailsSheet";
import { PainelComEstado } from "@/components/lux/monitoring/PainelComEstado";
import { DbHealthDashboard } from "@/components/lux/monitoring/DbHealthDashboard";
import { ScrapeQueuePanel } from "@/components/lux/monitoring/ScrapeQueuePanel";
import { ListChecks, Layers, ShieldAlert, FileText, Gauge, Activity } from "lucide-react";
import { PartitionAdvisoryPanel } from "@/components/lux/monitoring/PartitionAdvisoryPanel";
import { ResilienceSimulatorPanel } from "@/components/lux/monitoring/ResilienceSimulatorPanel";
import { CircuitBreakerPanel } from "@/components/lux/monitoring/CircuitBreakerPanel";
import { AutomationLogsPanel } from "@/components/lux/monitoring/AutomationLogsPanel";
import { AutomationStatusPanel } from "@/components/lux/monitoring/AutomationStatusPanel";
import { AuditTrailPanel } from "@/components/lux/monitoring/AuditTrailPanel";
import { DemoNotice } from "@/components/lux/DemoNotice";
import { useDemo } from "@/contexts/demo-context";

import { ErrosClientePanel } from "@/components/lux/monitoring/ErrosClientePanel";
import { TentativasLoginPanel } from "@/components/lux/monitoring/TentativasLoginPanel";
import { ApiLatencyPanel } from "@/components/lux/monitoring/ApiLatencyPanel";
import { ApiLatencyAlertSettingsCard } from "@/components/lux/monitoring/ApiLatencyAlertSettingsCard";
import { CircuitBreakerAlertSettingsCard } from "@/components/lux/monitoring/CircuitBreakerAlertSettingsCard";
import { CircuitBreakerHistoryCard } from "@/components/lux/monitoring/CircuitBreakerHistoryCard";
import { VaultCookiesPanel } from "@/components/lux/monitoring/VaultCookiesPanel";
import { OrgProxiesView } from "@/components/lux/OrgProxiesView";
import { DlqTriageView } from "@/components/lux/monitoring/DlqTriageView";
import { ScrapeLatencyPanel } from "@/components/lux/monitoring/ScrapeLatencyPanel";
import { IncidentsPanel } from "@/components/lux/monitoring/IncidentsPanel";
import { OrgRateLimitsView } from "@/components/lux/monitoring/OrgRateLimitsView";
import { ResilienceReport } from "@/components/lux/monitoring/ResilienceReport";
import { MultiQueueResilienceCard } from "@/components/lux/monitoring/MultiQueueResilienceCard";
import { RetryPolicyAdvisoriesPanel } from "@/components/lux/monitoring/RetryPolicyAdvisoriesPanel";
import { SystemRecoveryPanel } from "@/components/lux/monitoring/SystemRecoveryPanel";
import { ChaosEngineeringPanel } from "@/components/lux/monitoring/ChaosEngineeringPanel";
import { MonteCarloReportPanel } from "@/components/lux/monitoring/MonteCarloReportPanel";
import { WebScrapeView } from "@/components/lux/monitoring/WebScrapeView";
import { InstagramConnectionPanel } from "@/components/lux/monitoring/InstagramConnectionPanel";
import { InstagramEnqueuePanel } from "@/components/lux/monitoring/InstagramEnqueuePanel";
import { InstagramResultsPanel } from "@/components/lux/monitoring/InstagramResultsPanel";
import { DLQReplayPanel } from "@/components/lux/monitoring/DLQReplayPanel";
import { QaHistoryPanel } from "@/components/lux/monitoring/QaHistoryPanel";
import { ReaperHistoryPanel } from "@/components/lux/monitoring/ReaperHistoryPanel";
import { SlaCompliancePanel } from "@/components/lux/monitoring/SlaCompliancePanel";
import { SlaTrendChart } from "@/components/lux/monitoring/SlaTrendChart";
import { SlaRecommendationsCard } from "@/components/lux/monitoring/SlaRecommendationsCard";
import { SlaHistoryCard } from "@/components/lux/monitoring/SlaHistoryCard";
import { SlaAutoTuneBlockedCard } from "@/components/lux/monitoring/SlaAutoTuneBlockedCard";
import { RotinasHttpPanel } from "@/components/lux/monitoring/RotinasHttpPanel";
import { SourceComparisonReport } from "@/components/lux/monitoring/SourceComparisonReport";

import { RotateCcw } from "lucide-react";
import { Cookie, Shield, ShieldAlert as ShieldAlertIcon, Timer, LineChart as LineChartIcon, Sparkles, Zap, Globe, Camera, FlaskConical } from "lucide-react";

import { useRealtimeScrapeJobs } from "@/hooks/useRealtimeScrapeJobs";
import { useAuth } from "@/contexts/auth-context";
import { useCan, usePermissions } from "@/hooks/usePermissions";
import { ehAdminDaPlataforma as decidirAdminDaPlataforma } from "@/lib/abaLaboratorio";
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import type { Tables } from "@/integrations/supabase/types";
import { downloadCsv } from "@/lib/csv";
import { baixarRelatorioDoJob } from "@/lib/jobReportCsv";
import { useConfirm } from "@/hooks/confirm-context";
import { VoltarAoApp } from "@/components/lux/VoltarAoApp";
import { rotuloDoStatus, podeCancelar } from "@/lib/monitoringJobStatus";
import { cancelarExecucao, podeTentarDeNovo, tentarExecucaoDeNovo } from "@/lib/api/execucoes";

type ScrapeJobRow = Tables<"scrape_jobs">;

/** Lotes da exportação: o servidor corta respostas grandes sem avisar. */
const LOTE_EXPORTACAO = 1_000;
const MAX_LOTES_EXPORTACAO = 50;

const AutomationMonitoring = () => {
  // A-102: a aba "Tempo Real" renderizava o mesmo `AutomationsRealtimeView` da
  // tela "Automações (Tempo Real)" do menu lateral -- duas portas para a mesma
  // tela. Ficou só a do menu, que todo mundo alcança (esta pagina e so de admin).
  const [activeTab, setActiveTab] = useState("automation-status");
  const podeVerAuditoria = useCan("audit_logs", "view");
  const podeVerIntegracoes = useCan("integrations", "view");
  // A-103 / E093: as ferramentas de engenharia (Chaos, Monte Carlo, Auto-Tuner,
  // Histórico QA, Simulador de Falhas, Relatório de Resiliência) ficam na aba
  // Laboratório, que só o admin da plataforma -- o dono do escopo pessoal, sem
  // organização -- enxerga. O admin de uma organização usa o console para
  // operar o dia a dia, não para derrubar componentes de propósito.
  // A-103 / E093: as ferramentas de engenharia (Chaos, Monte Carlo, Auto-Tuner,
  // Histórico QA, Simulador de Falhas, Relatório de Resiliência) ficam na aba
  // Laboratório, que só o admin da plataforma -- o dono do escopo pessoal, sem
  // organização -- enxerga. O admin de uma organização usa o console para
  // operar o dia a dia, não para derrubar componentes de propósito.
  const { role, papelConhecido } = usePermissions();
  const { activeOrgId } = useActiveOrganization();
  const ehAdminDaPlataforma = decidirAdminDaPlataforma({
    papelConhecido,
    papel: role,
    organizacaoAtiva: activeOrgId,
  });
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [periodFilter, setPeriodFilter] = useState<string>("7"); // days
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [exportando, setExportando] = useState(false);
  const confirmar = useConfirm();
  const { toast } = useToast();
  const { user } = useAuth();
  const { isDemoMode } = useDemo();

  // Enable realtime updates for scrape jobs
  useRealtimeScrapeJobs();

  const [page, setPage] = useState(1);
  const pageSize = 12;

  const { data: jobs, isLoading: jobsLoading, error: jobsError, refetch: refetchJobs } = useQuery({
    queryKey: ["automation-jobs", page, searchTerm, statusFilter, periodFilter, user?.id],
    queryFn: async () => {
      const activeOrgId = getActiveOrgId();
      if (!activeOrgId) return { data: [], count: 0 };
      
      // 'estimated' usa pg_class.reltuples (O(1)) — evita scan completo em cada página.
      // Preciso o suficiente para paginação; ANALYZE mantém a estimativa atualizada.
      let query = db
        .from("scrape_jobs")
        .select("*", { count: "estimated" })
        .order("created_at", { ascending: false });
      
      if (searchTerm) {
        query = query.ilike("name", `%${searchTerm}%`);
      }

      if (statusFilter !== "all") {
        query = query.eq("status", statusFilter as ScrapeJobRow["status"]);
      }

      if (periodFilter !== "all") {
        const days = parseInt(periodFilter);
        const dateLimit = subDays(new Date(), days).toISOString();
        query = query.gte("created_at", dateLimit);
      }

      const { data, error, count } = await query.range((page - 1) * pageSize, page * pageSize - 1);
      if (error) throw error;
      return { data, count };
    }
  });

  const { data: alertSettings, error: alertsError, refetch: refetchAlerts } = useQuery({
    queryKey: ["automation-alerts", activeOrgId],
    queryFn: async () => {
      const { data, error } = await db.from("automation_alerts").select("*");
      if (error) throw error;
      return data;
    },
    enabled: !!activeOrgId,
  });

  // A-078: o canal "E-mail" so entrega se a organizacao tiver uma conta
  // conectada (o motor envia por ela). Sem conta, o aviso cai no sino -- e o
  // usuario precisa saber disso aqui, nao descobrir no silencio.
  const { data: contasDeEnvio } = useQuery({
    queryKey: ["contas-de-envio-para-alerta", activeOrgId],
    enabled: !!activeOrgId,
    queryFn: async () => {
      const { data, error } = await db
        .from("email_accounts")
        .select("id")
        .is("deleted_at", null)
        .eq("reconnect_required", false)
        .limit(1);
      if (error) throw error;
      return data ?? [];
    },
  });
  const semContaDeEnvio = (contasDeEnvio?.length ?? 0) === 0;

  const updateAlertMutation = useMutation({
    mutationFn: async ({ type, method, active }: { type: string, method: string, active: boolean }) => {
      const existing = alertSettings?.find(a => a.event_type === type && a.delivery_method === method);
      if (existing) {
        const { error } = await db.from("automation_alerts").update({ is_active: active }).eq("id", existing.id);
        if (error) throw error;
      } else if (user?.id) {
        const { error } = await db.from("automation_alerts").insert([{
          event_type: type,
          delivery_method: method,
          is_active: active,
          user_id: user.id
        }]);
        if (error) throw error;
      } else {
        throw new Error("Sessão sem usuário autenticado: entre novamente para salvar as preferências.");
      }
    },
    onSuccess: () => {
      refetchAlerts();
      toast({ title: "Configurações Salvas", description: "Suas preferências de alerta foram atualizadas." });
    },
    onError: (err: Error) => toast({ title: "Erro ao salvar as preferências de alerta", description: err.message, variant: "destructive" }),
  });

  const handleOpenDetails = (jobId: string) => {
    setSelectedJobId(jobId);
    setIsDetailsOpen(true);
  };

  const handleManualSync = () => {
    refetchJobs();
    toast({
      title: "Sincronizando",
      description: "Buscando atualizações de status...",
    });
  };

  /**
   * A-089: o CSV era montado à mão (`rows.map(e => e.join(","))`), sem aspas e
   * sem neutralizar fórmula, e levava só a página aberta. Agora passa por
   * `downloadCsv` (aspas, `;`/vírgula, BOM e `sanitizeCell`) e lê todas as
   * execuções do filtro em lotes.
   */
  const handleExportAll = async () => {
    if (exportando) return;
    setExportando(true);
    try {
      const linhas: (string | number)[][] = [];
      for (let lote = 0; lote < MAX_LOTES_EXPORTACAO; lote += 1) {
        let query = db
          .from("scrape_jobs")
          .select("id, name, status, results_count, created_at, started_at, completed_at")
          .order("created_at", { ascending: false });
        if (searchTerm) query = query.ilike("name", `%${searchTerm}%`);
        if (statusFilter !== "all") query = query.eq("status", statusFilter as ScrapeJobRow["status"]);
        if (periodFilter !== "all") {
          query = query.gte("created_at", subDays(new Date(), parseInt(periodFilter)).toISOString());
        }
        const { data, error } = await query.range(
          lote * LOTE_EXPORTACAO,
          (lote + 1) * LOTE_EXPORTACAO - 1,
        );
        if (error) throw error;
        const pagina = (data ?? []) as Pick<
          ScrapeJobRow,
          "id" | "name" | "status" | "results_count" | "created_at" | "started_at" | "completed_at"
        >[];
        pagina.forEach((job) => {
          linhas.push([
            job.id,
            job.name ?? "-",
            rotuloDoStatus(job.status),
            job.results_count ?? 0,
            job.created_at ? format(new Date(job.created_at), "dd/MM/yyyy HH:mm") : "-",
            job.started_at && job.completed_at
              ? `${differenceInSeconds(new Date(job.completed_at), new Date(job.started_at))}s`
              : "-",
          ]);
        });
        if (pagina.length < LOTE_EXPORTACAO) break;
      }

      if (linhas.length === 0) {
        toast({ title: "Nada a exportar", description: "Nenhuma execução no filtro atual." });
        return;
      }
      downloadCsv(
        `lux_monitoring_report_${format(new Date(), "yyyy-MM-dd")}.csv`,
        ["ID", "Nome", "Status", "Empresas", "Criado em", "Duração"],
        linhas,
      );
      toast({
        title: "Relatório exportado",
        description: `${linhas.length} execução(ões) no arquivo.`,
      });
    } catch {
      toast({ title: "Erro ao exportar", description: "Não foi possível montar o relatório.", variant: "destructive" });
    } finally {
      setExportando(false);
    }
  };

  /**
   * A-087: o item "Exportar Resultados" do menu do cartão não tinha ação. Agora
   * busca etapas e resultados da execução e baixa o mesmo relatório da aba de
   * detalhes.
   */
  const handleExportarResultados = async (job: ScrapeJobRow) => {
    try {
      const [etapas, resultados] = await Promise.all([
        db.from("automation_steps").select("*").eq("job_id", job.id).order("created_at", { ascending: true }),
        db.from("scrape_results").select("*, companies(*)").eq("job_id", job.id).order("created_at", { ascending: false }).limit(1000),
      ]);
      if (etapas.error) throw etapas.error;
      if (resultados.error) throw resultados.error;
      baixarRelatorioDoJob(
        job,
        (etapas.data ?? []) as { name?: string | null; status?: string | null; started_at?: string | null; message?: string | null; error_stack?: string | null }[],
        (resultados.data ?? []) as { companies?: Record<string, never> | null }[],
      );
      toast({ title: "Relatório gerado", description: `Resultados da execução ${job.name ?? job.id.slice(0, 8)}.` });
    } catch {
      toast({ title: "Erro ao exportar", description: "Não foi possível ler os resultados desta execução.", variant: "destructive" });
    }
  };

  /**
   * A-087 + A-093 (E039): "Cancelar Execução" pede confirmação e interrompe a
   * busca no provedor (`gmaps-proxy?action=cancel`) antes de marcar `cancelled`.
   * Antes só gravava o status e a busca seguia rodando.
   */
  const handleCancelarExecucao = async (job: ScrapeJobRow) => {
    const ok = await confirmar({
      title: "Cancelar esta execução?",
      description: `A execução "${job.name ?? job.id.slice(0, 8)}" fica marcada como cancelada. O histórico e os resultados já coletados continuam.`,
      confirmLabel: "Cancelar execução",
      variant: "destructive",
    });
    if (!ok) return;
    try {
      await cancelarExecucao(job);
      refetchJobs();
      toast({ title: "Execução cancelada", description: job.name ?? job.id.slice(0, 8) });
    } catch (erro) {
      toast({
        title: "Erro ao cancelar",
        description: erro instanceof Error ? erro.message : "Não foi possível cancelar a execução.",
        variant: "destructive",
      });
    }
  };

  /**
   * E039 (A-087): "Tentar de novo" só trocava o status para `pending`, o que
   * nenhum worker pegava — o `scrape-queue-worker` lê `scrape_queue`. Agora a
   * execução volta para a fila e o worker é acordado; a linha do job só vira
   * `pending` depois que o item existe.
   */
  const handleTentarDeNovo = async (job: ScrapeJobRow) => {
    if (!user?.id) {
      toast({
        title: "Entre para continuar",
        description: "É preciso estar identificado para reenfileirar uma execução.",
        variant: "destructive",
      });
      return;
    }
    try {
      await tentarExecucaoDeNovo(job, user.id);
      refetchJobs();
      toast({
        title: "Execução reenfileirada",
        description: `"${job.name ?? job.id.slice(0, 8)}" voltou para a fila e será reprocessada.`,
      });
    } catch (erro) {
      toast({
        title: "Erro ao tentar de novo",
        description: erro instanceof Error ? erro.message : "Não foi possível reenfileirar a execução.",
        variant: "destructive",
      });
    }
  };

  const jobsData = jobs?.data || [];  const totalCount = jobs?.count || 0;
  const totalPages = Math.ceil(totalCount / pageSize);

  const getStatusBadgeVariant = (status: string): "default" | "destructive" | "outline" | "secondary" => {
    switch (status) {
      case 'completed': return 'default';
      case 'failed': return 'destructive';
      case 'running':
      case 'working': return 'secondary';
      default: return 'outline';
    }
  };


  const isAlertActive = (type: string, method: string) => {
    return alertSettings?.find(a => a.event_type === type && a.delivery_method === method)?.is_active ?? false;
  };

  if (isDemoMode) {
    return <DemoNotice area="Monitoramento de Automações" onBack={() => window.location.assign("/")} />;
  }

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col gap-2">
        {/* A-099: esta rota abre sem menu lateral; sem isto a única saída era o
            botão "voltar" do navegador. */}
        <VoltarAoApp />
        <h1 className="text-3xl font-bold tracking-tight bg-gradient-to-r from-foreground to-primary bg-clip-text text-transparent">
          Monitoramento de Automações
        </h1>
        <p className="text-muted-foreground">
          Acompanhe o status, logs e auditoria de todas as execuções de scraping e enriquecimento.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input 
            placeholder="Buscar execuções..." 
            className="pl-9 bg-secondary/20 border-border/40 focus:bg-background transition-all"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="h-9 px-3 border-border/40 bg-secondary/10 flex items-center gap-2 font-normal">
            <Filter className="h-3.5 w-3.5 text-primary" />
            <select 
              className="bg-transparent border-none outline-none text-xs cursor-pointer font-medium"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="all">Todos os Status</option>
              <option value="completed">Concluídos</option>
              <option value="failed">Falhas</option>
              <option value="running">Executando</option>
              <option value="pending">Pendentes</option>
              <option value="cancelled">Cancelados</option>
            </select>
          </Badge>

          <Badge variant="outline" className="h-9 px-3 border-border/40 bg-secondary/10 flex items-center gap-2 font-normal">
            <Calendar className="h-3.5 w-3.5 text-primary" />
            <select 
              className="bg-transparent border-none outline-none text-xs cursor-pointer font-medium"
              value={periodFilter}
              onChange={(e) => setPeriodFilter(e.target.value)}
            >
              <option value="1">Últimas 24h</option>
              <option value="7">Últimos 7 dias</option>
              <option value="30">Últimos 30 dias</option>
              <option value="all">Todo o Período</option>
            </select>
          </Badge>
        </div>

        <div className="flex gap-2 ml-auto">
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="outline" size="sm" className="h-9 gap-2 border-border/40">
                <Bell className="h-4 w-4" />
                Alertas
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <Settings2 className="h-5 w-5 text-primary" />
                  Configurações de Alerta
                </DialogTitle>
                <DialogDescription>
                  Escolha como deseja ser notificado sobre suas automações.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-6 py-4">
                <PainelComEstado
                  falhou={!!alertsError}
                  mensagemErro="Não foi possível ler suas preferências de alerta — os interruptores não refletem o que está salvo."
                  aoTentarNovamente={() => refetchAlerts()}
                >
                <div className="space-y-4">
                  <h4 className="text-sm font-semibold border-b pb-2">Finalização com Sucesso</h4>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Bell className="h-4 w-4 opacity-70" />
                      <Label htmlFor="succ-push">Notificação Push</Label>
                    </div>
                    <Switch 
                      id="succ-push" 
                      checked={isAlertActive('job_completed', 'push')}
                      onCheckedChange={(v) => updateAlertMutation.mutate({ type: 'job_completed', method: 'push', active: v })}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Mail className="h-4 w-4 opacity-70" />
                      <Label htmlFor="succ-email">E-mail</Label>
                    </div>
                    <Switch 
                      id="succ-email" 
                      checked={isAlertActive('job_completed', 'email')}
                      onCheckedChange={(v) => updateAlertMutation.mutate({ type: 'job_completed', method: 'email', active: v })}
                    />
                  </div>
                  {semContaDeEnvio && (
                    <p className="text-[11px] text-muted-foreground">
                      Nenhuma conta de e-mail conectada nesta empresa: enquanto
                      isso, o aviso chega pelo sino. Conecte uma em Integrações →
                      Contas de e-mail.
                    </p>
                  )}
                </div>

                <div className="space-y-4">
                  <h4 className="text-sm font-semibold border-b pb-2 text-destructive">Falhas na Execução</h4>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Bell className="h-4 w-4 opacity-70" />
                      <Label htmlFor="fail-push">Notificação Push</Label>
                    </div>
                    <Switch 
                      id="fail-push" 
                      checked={isAlertActive('job_failed', 'push')}
                      onCheckedChange={(v) => updateAlertMutation.mutate({ type: 'job_failed', method: 'push', active: v })}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Mail className="h-4 w-4 opacity-70" />
                      <Label htmlFor="fail-email">E-mail</Label>
                    </div>
                    <Switch 
                      id="fail-email" 
                      checked={isAlertActive('job_failed', 'email')}
                      onCheckedChange={(v) => updateAlertMutation.mutate({ type: 'job_failed', method: 'email', active: v })}
                    />
                  </div>
                  {semContaDeEnvio && (
                    <p className="text-[11px] text-muted-foreground">
                      Nenhuma conta de e-mail conectada nesta empresa: enquanto
                      isso, o aviso chega pelo sino. Conecte uma em Integrações →
                      Contas de e-mail.
                    </p>
                  )}
                </div>
                </PainelComEstado>
              </div>
            </DialogContent>
          </Dialog>

          <Button variant="outline" size="sm" onClick={() => void handleExportAll()} disabled={exportando} aria-busy={exportando} className="h-9 gap-2 border-border/40">
            <Download className="h-4 w-4" />
            Exportar
          </Button>

          <Button variant="outline" size="sm" onClick={handleManualSync} className="h-9 gap-2 border-border/40">
            <RefreshCw className="h-4 w-4" />
            Sincronizar
          </Button>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        {/* A-091: são 30 abas. Numa linha só (padrão do TabsList) elas
            estouravam a largura do notebook e as últimas ficavam inalcançáveis;
            `flex-wrap` + `h-auto` deixa a lista quebrar em várias linhas. */}
        <TabsList className="flex h-auto flex-wrap justify-start gap-1 bg-secondary/50 border border-border/50">
          <TabsTrigger value="automation-status" className="gap-2">
            <Activity className="h-4 w-4" />
            Status Automações
          </TabsTrigger>
          <TabsTrigger value="runs" className="gap-2">
            <History className="h-4 w-4" />
            Execuções
          </TabsTrigger>
          {podeVerAuditoria && (
            <TabsTrigger value="audit" className="gap-2">
              <ShieldCheck className="h-4 w-4" />
              Trilha de Auditoria
            </TabsTrigger>
          )}
          {podeVerAuditoria && (
            <TabsTrigger value="login-attempts" className="gap-2">
              <LogIn className="h-4 w-4" />
              Tentativas de Login
            </TabsTrigger>
          )}
          {podeVerAuditoria && (
            <TabsTrigger value="client-errors" className="gap-2">
              <AlertTriangle className="h-4 w-4" />
              Erros do Cliente
            </TabsTrigger>
          )}
          <TabsTrigger value="database" className="gap-2">
            <Database className="h-4 w-4" />
            Saúde do Banco
          </TabsTrigger>
          <TabsTrigger value="recovery" className="gap-2">
                      <Activity className="h-4 w-4" />
                      Recuperação &amp; DR
                    </TabsTrigger>
                    <TabsTrigger value="queue" className="gap-2">
            <ListChecks className="h-4 w-4" />
            Fila de Scraping
          </TabsTrigger>
          <TabsTrigger value="partitions" className="gap-2">
            <Layers className="h-4 w-4" />
            Particionamento
          </TabsTrigger>
          <TabsTrigger value="circuit-breakers" className="gap-2">
            <ShieldCheck className="h-4 w-4" />
            Disjuntores
          </TabsTrigger>
          <TabsTrigger value="latency" className="gap-2">
            <Gauge className="h-4 w-4" />
            Latência
          </TabsTrigger>
          {ehAdminDaPlataforma && (
            <>
              {/* E093 / A-103: grupo Laboratório. Quem testa falha de propósito
                  é o admin da plataforma, não o admin do dia a dia. */}
              <span className="flex w-full items-center gap-2 px-2 pt-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                <FlaskConical className="h-3.5 w-3.5" />
                Laboratório
              </span>
              <TabsTrigger value="resilience" className="gap-2">
                <ShieldAlert className="h-4 w-4" />
                Simulador de Falhas
              </TabsTrigger>
              <TabsTrigger value="resilience-report" className="gap-2">
                <LineChartIcon className="h-4 w-4" />
                Resiliência
              </TabsTrigger>
              <TabsTrigger value="retry-tuner" className="gap-2">
                <Sparkles className="h-4 w-4" />
                Auto-Tuner
              </TabsTrigger>
              <TabsTrigger value="chaos" className="gap-2">
                <Zap className="h-4 w-4" />
                Chaos
              </TabsTrigger>
              <TabsTrigger value="monte-carlo" className="gap-2">
                <LineChartIcon className="h-4 w-4" />
                Monte Carlo
              </TabsTrigger>
              <TabsTrigger value="qa-history" className="gap-2">
                <FlaskConical className="h-4 w-4" />
                Histórico QA
              </TabsTrigger>
            </>
          )}
          <TabsTrigger value="automation-logs" className="gap-2">
            <FileText className="h-4 w-4" />
            Auditoria de Execução
          </TabsTrigger>
          {podeVerIntegracoes && (
            <TabsTrigger value="vault-cookies" className="gap-2">
              <Cookie className="h-4 w-4" />
              Cookies do Vault
            </TabsTrigger>
          )}
          <TabsTrigger value="proxies" className="gap-2">
            <Shield className="h-4 w-4" />
            Proxies
          </TabsTrigger>
          <TabsTrigger value="dlq-triage" className="gap-2">
            <ShieldAlertIcon className="h-4 w-4" />
            Triagem DLQ
          </TabsTrigger>
          <TabsTrigger value="incidentes" className="gap-2">
            <ShieldAlert className="h-4 w-4" />
            Incidentes
          </TabsTrigger>
          <TabsTrigger value="scrape-latency" className="gap-2">
            <Timer className="h-4 w-4" />
            Latência Motor
          </TabsTrigger>
          <TabsTrigger value="rate-limits" className="gap-2">
            <Gauge className="h-4 w-4" />
            Rate Limits
          </TabsTrigger>
          <TabsTrigger value="web-scrape" className="gap-2">            <Globe className="h-4 w-4" />
            Web Scrape
          </TabsTrigger>
          <TabsTrigger value="instagram" className="gap-2">
            <Camera className="h-4 w-4" />
            Instagram
          </TabsTrigger>
          <TabsTrigger value="dlq-replay" className="gap-2">
            <RotateCcw className="h-4 w-4" />
            DLQ Replay
          </TabsTrigger>
          <TabsTrigger value="reaper" className="gap-2">
            <RotateCcw className="h-4 w-4" />
            Reaper
          </TabsTrigger>
          <TabsTrigger value="sla" className="gap-2">
            <Timer className="h-4 w-4" />
            SLA
          </TabsTrigger>
          <TabsTrigger value="source-report" className="gap-2">
            <LineChartIcon className="h-4 w-4" />
            Lusha × Apollo
          </TabsTrigger>
          <TabsTrigger value="cron-http" className="gap-2">
            <Clock className="h-4 w-4" />
            Rotinas HTTP
          </TabsTrigger>
        </TabsList>

        <TabsContent value="incidentes" className="space-y-4">
          <IncidentsPanel />
        </TabsContent>

        <TabsContent value="source-report" className="space-y-4">
          <SourceComparisonReport />
        </TabsContent>

        <TabsContent value="cron-http" className="space-y-4">
          <RotinasHttpPanel />
        </TabsContent>

        <TabsContent value="qa-history" className="space-y-4">
          <QaHistoryPanel />
        </TabsContent>

        <TabsContent value="reaper" className="space-y-4">
          <ReaperHistoryPanel />
        </TabsContent>

        <TabsContent value="sla" className="space-y-4">
          <SlaCompliancePanel />
          <SlaRecommendationsCard />
          <SlaHistoryCard />
          <SlaAutoTuneBlockedCard />
          <SlaTrendChart />

        </TabsContent>

        <TabsContent value="dlq-replay" className="space-y-4">
          <DLQReplayPanel />
        </TabsContent>

        <TabsContent value="automation-status" className="space-y-4">
          <AutomationStatusPanel />
        </TabsContent>

        <TabsContent value="runs" className="space-y-4">
          <PainelComEstado
            carregando={jobsLoading}
            falhou={!!jobsError}
            mensagemErro={jobsError ? `Falha ao carregar as execuções: ${jobsError.message}` : undefined}
            aoTentarNovamente={() => refetchJobs()}
            vazio={jobsData.length === 0}
            mensagemVazio="Nenhuma execução encontrada com os filtros atuais."
            esqueleto={
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {[1,2,3].map(i => <div key={i} className="h-48 glass rounded-xl animate-pulse" />)}
              </div>
            }
          >
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {jobsData.map((job: ScrapeJobRow) => (
                <motion.div
                  key={job.id}
                  layout
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                >
                  <Card className="glass group hover:border-primary/30 transition-all cursor-pointer" onClick={() => handleOpenDetails(job.id)}>
                    <CardHeader className="pb-3">
                      <div className="flex items-start justify-between">
                        <div className="space-y-1">
                          <CardTitle className="text-base flex items-center gap-2">
                            {job.name || "Tarefa Sem Nome"}
                            {job.status === 'completed' && <CheckCircle2 className="h-4 w-4 text-primary" />}
                            {job.status === 'failed' && <XCircle className="h-4 w-4 text-destructive" />}
                            {job.status === 'cancelled' && <XCircle className="h-4 w-4 text-muted-foreground" />}
                            {(job.status === 'running' || job.status === 'working') && <Clock className="h-4 w-4 text-primary animate-spin" />}
                          </CardTitle>
                          <CardDescription className="text-xs font-mono">
                            ID: {job.external_id || job.id.slice(0,8)}
                          </CardDescription>
                        </div>
                        <Badge variant={getStatusBadgeVariant(job.status)}>
                          {rotuloDoStatus(job.status)}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span className="flex items-center gap-1.5">
                          <Building2 className="h-3 w-3" />
                          {job.results_count || 0} empresas
                        </span>
                        <span className="flex items-center gap-1.5">
                          <Calendar className="h-3 w-3" />
                          {job.created_at ? format(new Date(job.created_at), "dd MMM, HH:mm", { locale: ptBR }) : '-'}
                        </span>
                      </div>
                      
                      {job.error_message && (
                        <div className="p-2 rounded bg-destructive/10 border border-destructive/20 text-[10px] text-destructive font-mono truncate">
                          {job.error_message}
                        </div>
                      )}

                      <div className="flex gap-2">
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          className="w-full text-xs gap-1.5 h-8 hover:bg-primary/10 hover:text-primary transition-colors"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenDetails(job.id);
                          }}
                        >
                          <Terminal className="h-3 w-3" />
                          Logs & Detalhes
                        </Button>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="sm" className="w-8 h-8 p-0" onClick={(e) => e.stopPropagation()}>
                              <MoreVertical className="h-3 w-3" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="bg-background/95 backdrop-blur-lg">
                            <DropdownMenuItem
                              className="gap-2 text-xs"
                              onClick={(e) => { e.stopPropagation(); void handleExportarResultados(job); }}
                            >
                              <ExternalLink className="h-3 w-3" />
                              Exportar Resultados
                            </DropdownMenuItem>
                            {podeTentarDeNovo(job) && (
                              <DropdownMenuItem
                                className="gap-2 text-xs"
                                onClick={(e) => { e.stopPropagation(); void handleTentarDeNovo(job); }}
                              >
                                <RotateCcw className="h-3 w-3" />
                                Tentar Novamente
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuItem
                              className="gap-2 text-xs text-destructive"
                              disabled={!podeCancelar(job.status)}
                              onClick={(e) => { e.stopPropagation(); void handleCancelarExecucao(job); }}
                            >
                              <XCircle className="h-3 w-3" />
                              Cancelar Execução
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
              {totalPages > 1 && (
                <div className="flex items-center justify-center gap-2 mt-6">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage(p => Math.max(1, p - 1))}
                    disabled={page === 1}
                  >
                    Anterior
                  </Button>
                  <span className="text-sm text-muted-foreground">
                    Página {page} de {totalPages}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                    disabled={page === totalPages}
                  >
                    Próxima
                  </Button>
                </div>
              )}
            </div>
          </PainelComEstado>
        </TabsContent>

        <TabsContent value="audit">
          <AuditTrailPanel />
        </TabsContent>

        <TabsContent value="login-attempts">
          <TentativasLoginPanel />
        </TabsContent>

        <TabsContent value="client-errors">
          <ErrosClientePanel />
        </TabsContent>

        <TabsContent value="database" className="space-y-4">
          <DbHealthDashboard />
        </TabsContent>

        <TabsContent value="recovery" className="space-y-4">
                  <SystemRecoveryPanel />
                </TabsContent>

                <TabsContent value="queue" className="space-y-4">
          <ScrapeQueuePanel />
        </TabsContent>

        <TabsContent value="partitions" className="space-y-4">
          <PartitionAdvisoryPanel />
        </TabsContent>

        <TabsContent value="resilience" className="space-y-4">
          <ResilienceSimulatorPanel />
        </TabsContent>

        <TabsContent value="circuit-breakers" className="space-y-4">
          <CircuitBreakerPanel />
          <CircuitBreakerHistoryCard />
          <CircuitBreakerAlertSettingsCard />
        </TabsContent>

        <TabsContent value="latency" className="space-y-4">
          <ApiLatencyPanel />
          <ApiLatencyAlertSettingsCard />
        </TabsContent>

        <TabsContent value="automation-logs" className="space-y-4">

          <AutomationLogsPanel />
        </TabsContent>

        <TabsContent value="vault-cookies" className="space-y-4">
          <VaultCookiesPanel />
        </TabsContent>

        <TabsContent value="proxies" className="space-y-4">
          <OrgProxiesView />
        </TabsContent>

        <TabsContent value="dlq-triage" className="space-y-4">
          <DlqTriageView />
        </TabsContent>

        <TabsContent value="scrape-latency" className="space-y-4">
          <ScrapeLatencyPanel />
        </TabsContent>

        <TabsContent value="rate-limits" className="space-y-4">
          <OrgRateLimitsView />
        </TabsContent>

        <TabsContent value="resilience-report" className="space-y-4">
          <MultiQueueResilienceCard />
          <ResilienceReport />
        </TabsContent>

        <TabsContent value="retry-tuner" className="space-y-4">
          <RetryPolicyAdvisoriesPanel />
        </TabsContent>

        <TabsContent value="chaos" className="space-y-4">
          <ChaosEngineeringPanel />
        </TabsContent>

        <TabsContent value="monte-carlo" className="space-y-4">
          <MonteCarloReportPanel />
        </TabsContent>

        <TabsContent value="web-scrape" className="space-y-4">
          <WebScrapeView />
        </TabsContent>

        <TabsContent value="instagram" className="space-y-4">
          <InstagramConnectionPanel />
          <InstagramEnqueuePanel />
          <InstagramResultsPanel />
        </TabsContent>

      </Tabs>

      <JobDetailsSheet 
        jobId={selectedJobId} 
        open={isDetailsOpen} 
        onOpenChange={setIsDetailsOpen} 
      />
    </div>
  );
};

export default AutomationMonitoring;
