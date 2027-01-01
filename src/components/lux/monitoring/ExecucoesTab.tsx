import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Building2, Calendar, CheckCircle2, Clock, Download, ExternalLink, Filter,
  MoreVertical, RefreshCw, RotateCcw, Search, Terminal, XCircle,
} from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { differenceInSeconds, format, subDays } from "date-fns";
import { ptBR } from "date-fns/locale";
import { motion } from "framer-motion";
import { db, getActiveOrgId } from "@/integrations/supabase/withOrg";
import { useAuth } from "@/contexts/auth-context";
import { useToast } from "@/hooks/use-toast";
import { useConfirm } from "@/hooks/confirm-context";
import { useRealtimeScrapeJobs } from "@/hooks/useRealtimeScrapeJobs";
import { PainelComEstado } from "@/components/lux/monitoring/PainelComEstado";
import { JobDetailsSheet } from "@/components/lux/monitoring/JobDetailsSheet";
import { downloadCsv } from "@/lib/csv";
import { baixarRelatorioDoJob } from "@/lib/jobReportCsv";
import { rotuloDoStatus, podeCancelar } from "@/lib/monitoringJobStatus";
import {
  cancelarExecucao,
  podeTentarDeNovo,
  tentarExecucaoDeNovo,
} from "@/lib/api/execucoes";
import type { Tables } from "@/integrations/supabase/types";

type ScrapeJobRow = Tables<"scrape_jobs">;

/** Lotes da exportação: o servidor corta respostas grandes sem avisar. */
const LOTE_EXPORTACAO = 1_000;
const MAX_LOTES_EXPORTACAO = 50;

/**
 * Aba "Execuções" do Monitoramento (E112 / A-111).
 *
 * Tem arquivo próprio para que a busca, os filtros e a paginação desta aba não
 * pesem no carregamento das outras. Comportamento, textos e consultas são
 * exatamente os da versão que vivia dentro de Monitoring.tsx.
 */
export function ExecucoesTab() {

  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [periodFilter, setPeriodFilter] = useState<string>("7"); // days
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [exportando, setExportando] = useState(false);
  const confirmar = useConfirm();
  const { toast } = useToast();
  const { user } = useAuth();

  useRealtimeScrapeJobs();

  const [page, setPage] = useState(1);
  const pageSize = 12;
  const { data: jobs, isLoading: jobsLoading, error: jobsError, refetch: refetchJobs } = useQuery({
    queryKey: ["automation-jobs", page, searchTerm, statusFilter, periodFilter, user?.id],
    queryFn: async () => {
      const orgAtual = getActiveOrgId();
      if (!orgAtual) return { data: [], count: 0 };
      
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

  const jobsData = jobs?.data || [];
  const totalCount = jobs?.count || 0;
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

  return (
    <div className="space-y-4">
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
              aria-label="Filtrar por status"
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
              aria-label="Filtrar por período"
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
                        <DropdownMenuItem
                          className="gap-2 text-xs"
                          disabled={!podeTentarDeNovo(job)}
                          onClick={(e) => { e.stopPropagation(); void handleTentarDeNovo(job); }}
                        >
                          <RotateCcw className="h-3 w-3" />
                          Tentar de novo
                        </DropdownMenuItem>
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

      <JobDetailsSheet
        jobId={selectedJobId}
        open={isDetailsOpen}
        onOpenChange={setIsDetailsOpen}
      />
    </div>
  );
}
