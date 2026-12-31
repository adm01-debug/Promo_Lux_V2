import { useState } from "react";
import { Play, Pause, Trash2, Loader2, ArrowRight, Globe, ChevronRight, Activity, Database, Filter, Mail, Clock, GitBranch, Bell, Webhook, Tag, CalendarClock, Zap, History } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { AGENDA_OPCOES, agendaDoWorkflow, rotuloDaAgenda } from "@/lib/workflows/agenda";
import type { Workflow } from "@/lib/api/workflows";
import { RunHistoryDrawer, type RunDoWorkflow } from "@/components/lux/workflows/RunHistoryDrawer";
import {
  EVENTOS_DE_WORKFLOW,
  FILTROS_DE_EVENTO,
  ROTULOS_DE_EVENTO,
  TODOS_OS_VALORES,
  alternarGatilhoNaLista,
  aplicarFiltroNoGatilho,
  gatilhosDoWorkflow,
  rotuloDoGatilho,
  type EventoDeWorkflow,
  type GatilhoDeWorkflow,
} from "@/lib/workflows/eventos";

const statusConfig: Record<string, { label: string; color: string; icon: React.ReactNode }> = {
  active: { label: "Ativo", color: "bg-success/20 text-success border-success/30", icon: <Play className="h-3 w-3" /> },
  paused: { label: "Pausado", color: "bg-warning/20 text-warning border-warning/30", icon: <Pause className="h-3 w-3" /> },
  draft: { label: "Rascunho", color: "bg-muted-foreground/20 text-muted-foreground border-muted-foreground/30", icon: null },
  error: { label: "Erro", color: "bg-destructive/20 text-destructive border-destructive/30", icon: null },
  running: { label: "Executando", color: "bg-primary/20 text-primary border-primary/30", icon: <Loader2 className="h-3 w-3 animate-spin" /> },
};

const stepIcons: Record<string, React.ReactNode> = {
  source:    <Globe className="h-3.5 w-3.5" />,
  scrape:    <Globe className="h-3.5 w-3.5" />,
  enrich:    <Database className="h-3.5 w-3.5" />,
  filter:    <Filter className="h-3.5 w-3.5" />,
  action:    <Database className="h-3.5 w-3.5" />,
  email:     <Mail className="h-3.5 w-3.5" />,
  wait:      <Clock className="h-3.5 w-3.5" />,
  condition: <GitBranch className="h-3.5 w-3.5" />,
  notify:    <Bell className="h-3.5 w-3.5" />,
  webhook:   <Webhook className="h-3.5 w-3.5" />,
  tag:       <Tag className="h-3.5 w-3.5" />,
};

const stepColors: Record<string, string> = {
  source:    "bg-info/20 text-info-text border-info/30",
  scrape:    "bg-info/20 text-info-text border-info/30",
  enrich:    "bg-primary/20 text-primary-text border-primary/30",
  filter:    "bg-warning/20 text-warning-text border-warning/30",
  action:    "bg-success/20 text-success-text border-success/30",
  email:     "bg-success/20 text-success-text border-success/30",
  wait:      "bg-muted-foreground/20 text-muted-foreground border-muted-foreground/30",
  condition: "bg-warning/20 text-warning-text border-warning/30",
  notify:    "bg-primary/20 text-primary-text border-primary/30",
  webhook:   "bg-info/20 text-info-text border-info/30",
  tag:       "bg-success/20 text-success-text border-success/30",
};

const temPassoDeEmail = (wf: Workflow) =>
  ((wf.steps ?? []) as { type?: string }[]).some((s) => s.type === "email");

interface WorkflowCardProps {
  workflow: Workflow;
  index: number;
  isExpanded: boolean;
  isRunning: boolean;
  onToggleExpand: () => void;
  onRun: (id: string) => void;
  onToggleStatus: (id: string, status: string) => void;
  /** `minutos`: 0 = manual; null = volta ao padrao do motor. */
  onUpdateSchedule?: (id: string, minutos: number | null) => void;
  /** Gatilhos por evento (item E3). */
  onUpdateTriggers?: (id: string, gatilhos: GatilhoDeWorkflow[]) => void;
  onDelete: (id: string) => void;
  onViewRun?: (runId: string) => void;
  canDelete?: boolean;
  canEdit?: boolean;
  /** `true` quando o dono da automação não tem conta de e-mail pronta. */
  semContaDeEmail?: boolean;
}

// E041 / A-066: mesmos tipos do editor e do motor (`scrape`, `enrich`, `filter`).
const defaultSteps = [
  { id: "s1", type: "scrape" as const, label: "Google Maps Scraper", provider: "gmaps.atomicabr" },
  { id: "s2", type: "enrich" as const, label: "Importar & Enriquecer", provider: "Waterfall" },
  { id: "s3", type: "filter" as const, label: "Scoring IPC", provider: "LUX IA" },
];

export const WorkflowCard = ({ workflow: wf, index, isExpanded, isRunning, onToggleExpand, onRun, onToggleStatus, onUpdateSchedule, onUpdateTriggers, onDelete, onViewRun, canDelete = true, canEdit = true, semContaDeEmail = false }: WorkflowCardProps) => {
  const config = statusConfig[wf.status] || statusConfig.draft;
  const steps = (wf.steps || defaultSteps) as typeof defaultSteps;
  const lastRun = wf.workflow_runs?.[0];
  const [historicoAberto, setHistoricoAberto] = useState(false);
  const agenda = agendaDoWorkflow(wf.config);
  const gatilhos = gatilhosDoWorkflow(wf.config);

  const alternarGatilho = (evento: EventoDeWorkflow) => {
    onUpdateTriggers?.(wf.id, alternarGatilhoNaLista(gatilhos, evento));
  };

  const trocarFiltro = (evento: EventoDeWorkflow, valor: string) => {
    onUpdateTriggers?.(wf.id, aplicarFiltroNoGatilho(gatilhos, evento, valor));
  };

  return (
    <motion.div
      data-workflow-id={wf.id}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.06 }}
      className="glass rounded-lg overflow-hidden transition-all duration-300 hover:shadow-[0_0_20px_-6px_hsl(var(--primary)/0.2)] hover:border-primary/20 border border-transparent"
    >
      <button
        className="w-full p-5 text-left flex items-center justify-between hover:bg-primary/5 transition-colors"
        onClick={onToggleExpand}
      >
        <div className="flex items-center gap-4 flex-wrap">
          <div className="flex items-center gap-1">
            {steps.map((step, si) => (
              <div key={step.id} className="flex items-center gap-1">
                <div className={cn("h-7 w-7 rounded-md flex items-center justify-center border", stepColors[step.type])}>
                  {stepIcons[step.type] || <Globe className="h-3.5 w-3.5" />}
                </div>
                {si < steps.length - 1 && <ArrowRight className="h-3 w-3 text-muted-foreground" />}
              </div>
            ))}
          </div>
          <div>
            <p className="font-medium text-sm text-foreground">{wf.name}</p>
            <p className="text-xs text-muted-foreground mt-0.5">{wf.description}</p>
            {semContaDeEmail && temPassoDeEmail(wf) && (
              <p className="text-xs text-warning-text mt-1">
                O passo de e-mail vai falhar: não há conta de e-mail conectada. Conecte uma em Integrações.
              </p>
            )}
          </div>
        </div>
        <div className="flex items-center gap-3 flex-shrink-0">
          <Badge variant="outline" className={`text-xs ${config.color} gap-1`}>
            {config.icon} {config.label}
          </Badge>
          <ChevronRight className={cn("h-4 w-4 text-muted-foreground transition-transform", isExpanded && "rotate-90")} />
        </div>
      </button>

      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="border-t border-border/30 p-5 space-y-4">
              {/* Visual pipeline */}
              <div className="flex items-center gap-3 overflow-x-auto pb-2">
                {steps.map((step, si) => (
                  <motion.div key={step.id} initial={{ opacity: 0, x: -12 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: si * 0.08 }} className="flex items-center gap-3">
                    <div className={cn("rounded-lg border p-3 min-w-[140px]", stepColors[step.type])}>
                      <div className="flex items-center gap-2 mb-1">
                        {stepIcons[step.type] || <Globe className="h-3.5 w-3.5" />}
                        <span className="text-xs font-medium">{step.label}</span>
                      </div>
                      {step.provider && <p className="text-[10px] opacity-70">{step.provider}</p>}
                    </div>
                    {si < steps.length - 1 && <ArrowRight className="h-4 w-4 text-muted-foreground flex-shrink-0" />}
                  </motion.div>
                ))}
              </div>

              {/* Stats */}
              <div className="flex items-center gap-6 text-sm flex-wrap">
                <div><span className="text-muted-foreground">Processados:</span><span className="ml-2 font-mono font-bold text-foreground">{(wf.leads_processed || 0).toLocaleString("pt-BR")}</span></div>
                <div><span className="text-muted-foreground">Qualificados:</span><span className="ml-2 font-mono font-bold text-success">{(wf.leads_qualified || 0).toLocaleString("pt-BR")}</span></div>
                <div><span className="text-muted-foreground">Taxa:</span><span className="ml-2 font-mono font-bold text-primary">{wf.success_rate || 0}%</span></div>
                <div><span className="text-muted-foreground">Último run:</span><span className="ml-2 text-foreground">{wf.last_run_at ? new Date(wf.last_run_at).toLocaleString("pt-BR") : "Nunca"}</span></div>
              </div>

              {/* Agenda do agendador (cron run-scheduled) */}
              <div className="flex items-center gap-3 flex-wrap">
                <div className="flex items-center gap-2 text-sm">
                  <CalendarClock className="h-4 w-4 text-muted-foreground" />
                  <span className="text-muted-foreground">Agenda:</span>
                </div>
                {canEdit && onUpdateSchedule ? (
                  <Select
                    value={agenda === null ? "padrao" : String(agenda)}
                    onValueChange={(valor) => onUpdateSchedule(wf.id, valor === "padrao" ? null : Number(valor))}
                  >
                    <SelectTrigger className="h-8 w-[240px] text-xs" aria-label={`Agenda do workflow ${wf.name}`}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="padrao">{rotuloDaAgenda(null)}</SelectItem>
                      {AGENDA_OPCOES.map((opcao) => (
                        <SelectItem key={String(opcao.minutos)} value={String(opcao.minutos)}>{opcao.label}</SelectItem>
                      ))}
                      {agenda !== null && !AGENDA_OPCOES.some((o) => o.minutos === agenda) && (
                        <SelectItem value={String(agenda)}>{rotuloDaAgenda(agenda)}</SelectItem>
                      )}
                    </SelectContent>
                  </Select>
                ) : (
                  <span className="text-sm text-foreground">{rotuloDaAgenda(agenda)}</span>
                )}
                {wf.status === "active" && agenda === 0 && (
                  <span className="text-[11px] text-warning">Ativo, mas só roda no clique de "Executar Agora".</span>
                )}
              </div>

              {/* Gatilhos por evento (item E3) */}
              {canEdit && onUpdateTriggers && (
                <div className="glass rounded-lg p-3 space-y-2">
                  <div className="flex items-center gap-2 text-sm">
                    <Zap className="h-4 w-4 text-muted-foreground" />
                    <span className="text-muted-foreground">Disparar quando:</span>
                    {gatilhos.length === 0 && (
                      <span className="text-[11px] text-muted-foreground">nenhum evento (só agenda ou clique)</span>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {EVENTOS_DE_WORKFLOW.map((evento) => {
                      const ativo = gatilhos.some((g) => g.event === evento);
                      return (
                        <Button
                          key={evento}
                          size="sm"
                          variant={ativo ? "default" : "outline"}
                          className="text-xs gap-1"
                          aria-pressed={ativo}
                          onClick={(e) => { e.stopPropagation(); alternarGatilho(evento); }}
                        >
                          {ROTULOS_DE_EVENTO[evento].titulo}
                        </Button>
                      );
                    })}
                  </div>
                  {EVENTOS_DE_WORKFLOW.map((evento) => {
                    const filtroDoEvento = FILTROS_DE_EVENTO[evento];
                    const gatilho = gatilhos.find((g) => g.event === evento);
                    if (!filtroDoEvento || !gatilho) return null;
                    return (
                      <Select
                        key={evento}
                        value={gatilho.filtro[filtroDoEvento.chave] ?? TODOS_OS_VALORES}
                        onValueChange={(valor) => trocarFiltro(evento, valor)}
                      >
                        <SelectTrigger className="h-8 w-[260px] text-xs" aria-label={`Filtro do gatilho ${ROTULOS_DE_EVENTO[evento].titulo}`}>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value={TODOS_OS_VALORES}>Qualquer estágio</SelectItem>
                          {filtroDoEvento.opcoes.map((opcao) => (
                            <SelectItem key={opcao.valor} value={opcao.valor}>{opcao.label}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    );
                  })}
                </div>
              )}
              {!(canEdit && onUpdateTriggers) && gatilhos.length > 0 && (
                <div className="glass rounded-lg p-3 flex flex-wrap items-center gap-2 text-sm">
                  <Zap className="h-4 w-4 text-muted-foreground" />
                  <span className="text-muted-foreground">Disparar quando:</span>
                  {gatilhos.map((g, i) => (
                    <Badge key={`${g.event}-${i}`} variant="secondary" className="text-xs">{rotuloDoGatilho(g)}</Badge>
                  ))}
                </div>
              )}

              {/* E5: run pausado num passo de espera */}
              {lastRun?.status === "paused" && lastRun.waiting_until && (
                <div className="rounded-md border border-warning/30 bg-warning/5 p-2 text-[11px] text-warning flex items-center gap-1.5">
                  <Clock className="h-3 w-3 shrink-0" />
                  Aguardando retomada agendada para{" "}
                  {format(new Date(lastRun.waiting_until), "dd/MM 'às' HH:mm", {
                    locale: ptBR,
                  })}
                </div>
              )}

              {/* Last run results */}
              {lastRun?.results && Object.keys(lastRun.results).length > 0 && (
                <div className="glass rounded-lg p-3 space-y-2">
                  <p className="text-[10px] uppercase tracking-widest text-muted-foreground">Último resultado</p>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
                    {lastRun.results.scrape && <div><span className="text-muted-foreground">Scrape:</span><span className="ml-1 text-foreground font-medium">{lastRun.results.scrape.status || "—"}</span></div>}
                    {lastRun.results.enrich && <div><span className="text-muted-foreground">Importados:</span><span className="ml-1 text-foreground font-medium">{lastRun.results.enrich.companies_imported ?? "—"}</span></div>}
                    {lastRun.results.ipc_score && <div><span className="text-muted-foreground">Scored:</span><span className="ml-1 text-foreground font-medium">{lastRun.results.ipc_score.companies_scored ?? "—"}</span></div>}
                    {lastRun.results.summary && <div><span className="text-muted-foreground">Qualificados:</span><span className="ml-1 text-success font-bold">{lastRun.results.summary.qualified ?? "—"}</span></div>}
                  </div>
                </div>
              )}

              {/* Gap F11: histórico completo de execuções */}
              <RunHistoryDrawer
                workflowId={wf.id}
                workflowName={wf.name}
                open={historicoAberto}
                onOpenChange={setHistoricoAberto}
                onViewRun={onViewRun}
                runsDemo={(wf.workflow_runs ?? []) as unknown as RunDoWorkflow[]}
              />

              {/* Progress bar */}
              {(wf.success_rate || 0) > 0 && (
                <div className="h-1.5 bg-secondary rounded-full overflow-hidden">
                  <motion.div className="h-full bg-primary rounded-full" initial={{ width: 0 }} animate={{ width: `${wf.success_rate}%` }} transition={{ duration: 0.8, delay: 0.2 }} />
                </div>
              )}

              <div className="flex gap-2 flex-wrap">
                {canEdit && (
                  <Button size="sm" className="gap-1.5 text-xs" disabled={isRunning} onClick={(e) => { e.stopPropagation(); onRun(wf.id); }}>
                    {isRunning ? <Loader2 className="h-3 w-3 animate-spin" /> : <Play className="h-3 w-3" />}
                    {isRunning ? "Executando..." : "Executar Agora"}
                  </Button>
                )}
                {lastRun?.id && onViewRun && (
                  <Button size="sm" variant="outline" className="gap-1 text-xs" onClick={(e) => { e.stopPropagation(); onViewRun(lastRun.id); }}>
                    <Activity className="h-3 w-3" /> Ver Execução
                  </Button>
                )}
                <Button size="sm" variant="outline" className="gap-1 text-xs" onClick={(e) => { e.stopPropagation(); setHistoricoAberto(true); }}>
                  <History className="h-3 w-3" /> Histórico
                </Button>
                {canEdit && wf.status === "active" ? (
                  <Button size="sm" variant="outline" className="gap-1 text-xs" onClick={(e) => { e.stopPropagation(); onToggleStatus(wf.id, "paused"); }}>
                    <Pause className="h-3 w-3" /> Pausar
                  </Button>
                ) : canEdit && wf.status === "paused" ? (
                  <Button size="sm" variant="outline" className="gap-1 text-xs" onClick={(e) => { e.stopPropagation(); onToggleStatus(wf.id, "active"); }}>
                    <Play className="h-3 w-3" /> Ativar
                  </Button>
                ) : null}
                {canDelete && (
                  <Button size="sm" variant="ghost" className="gap-1 text-xs text-destructive hover:text-destructive" onClick={(e) => { e.stopPropagation(); onDelete(wf.id); }}>
                    <Trash2 className="h-3 w-3" /> Remover
                  </Button>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};
