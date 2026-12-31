import { db } from "@/integrations/supabase/withOrg";
import { exigirLinhaGravada } from "@/lib/write-guard";
import { avisarNoConsole } from "@/lib/consoleDeErro";
import { useState } from "react";
import { useAcaoDeAtalho } from "@/lib/acaoDeAtalho";
import { ViewSkeleton } from "@/components/lux/ViewSkeleton";
import { DataError } from "@/components/lux/DataError";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { StepProgress } from "@/components/lux/StepProgress";
import { Plus, ArrowRight, Globe, Zap, Loader2, Database, Filter } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { workflowApi, type Workflow, type WorkflowPhase } from "@/lib/api/workflows";
import type { Json, Tables } from "@/integrations/supabase/types";
import { JobDetailsSheet } from "@/components/lux/monitoring/JobDetailsSheet";
import { WorkflowEditor, type WorkflowStep } from "@/components/automation/WorkflowEditor";
import { useDemo } from "@/contexts/demo-context";
import { useAuth } from "@/contexts/auth-context";
import { useActiveOrganization } from "@/contexts/active-org-context";
import { DEMO_WORKFLOWS } from "@/lib/demoData";
import { toast } from "@/hooks/use-toast";
import { WorkflowCard } from "./workflows/WorkflowCard";
import { useCan } from "@/hooks/usePermissions";
import { useContaDeEnvio } from "@/hooks/useContaDeEnvio";
import { useConfirmarAcao } from "@/hooks/useConfirmarAcao";
import type { GatilhoDeWorkflow } from "@/lib/workflows/eventos";

// E041 / A-066: as chaves são os tipos de passo do editor e do motor
// (`scrape`, `enrich`, `filter`). "source" e "action" não existiam no motor.
const stepColors: Record<string, string> = {
  scrape: "bg-info/20 text-info-text border-info/30",
  enrich: "bg-primary/20 text-primary-text border-primary/30",
  filter: "bg-warning/20 text-warning-text border-warning/30",
};

const stepIcons: Record<string, React.ReactNode> = {
  scrape: <Globe className="h-3.5 w-3.5" />,
  enrich: <Database className="h-3.5 w-3.5" />,
  filter: <Filter className="h-3.5 w-3.5" />,
};

type DefaultStep = {
  id: string;
  type: "scrape" | "enrich" | "filter";
  label: string;
  provider: string;
  phase?: WorkflowPhase;
};

const defaultSteps: DefaultStep[] = [
  { id: "s1", type: "scrape", label: "Google Maps Scraper", provider: "gmaps.atomicabr", phase: "scrape" },
  { id: "s2", type: "enrich", label: "Importar & Enriquecer", provider: "Waterfall", phase: "enrich" },
  { id: "s3", type: "filter", label: "Scoring IPC", provider: "LUX IA", phase: "ipc_score" },
];

const phaseOptions: { phase: WorkflowPhase; label: string; hint: string }[] = [
  { phase: "scrape", label: "Coletar no Google Maps", hint: "Busca empresas pelas keywords e raio" },
  { phase: "enrich", label: "Enriquecer contatos", hint: "Importa empresas e extrai emails dos sites" },
  { phase: "ipc_score", label: "Qualificar por IPC", hint: "Calcula a pontuação de cada lead" },
];

export const WorkflowsView = () => {
  const confirmarAcao = useConfirmarAcao();
  const { isDemoMode } = useDemo();
  const { activeOrgId } = useActiveOrganization();
  const canCreate = useCan("workflows", "create");
  const canEdit = useCan("workflows", "edit");
  const canDelete = useCan("workflows", "delete");
  const queryClient = useQueryClient();
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  // A-090: "Criar Workflow" na paleta de comandos (Ctrl+K) abre este
  // formulário; antes só trocava de tela.
  useAcaoDeAtalho("workflows", "novo", () => { if (canCreate) setCreateOpen(true); });

  // E049: escolher um workflow na paleta de comandos (Ctrl+K) só trocava de
  // tela. Agora expande o cartão e rola até ele.
  useAcaoDeAtalho("workflows", "abrir", (dados) => {
    const id = typeof dados?.id === "string" ? dados.id : null;
    if (!id) return;
    setExpandedId(id);
    requestAnimationFrame(() => {
      document
        .querySelector(`[data-workflow-id="${id}"]`)
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
    });
  });
  const [runDetailsOpen, setRunDetailsOpen] = useState(false);
  const [selectedRunId, setSelectedRunId] = useState<string | null>(null);
  const [createMode, setCreateMode] = useState<"simple" | "advanced">("simple");
  const [advancedSteps, setAdvancedSteps] = useState<WorkflowStep[]>([]);
  const [newName, setNewName] = useState("Google Maps → Enriquecimento → IPC");
  const [newDescription, setNewDescription] = useState("Raspa empresas, enriquece dados de contato e qualifica pelo IPC automaticamente");
  const [keywords, setKeywords] = useState("restaurantes, bares");
  const [radius, setRadius] = useState(10000);
  const [extractEmail, setExtractEmail] = useState(true);
  const [enabledPhases, setEnabledPhases] = useState<WorkflowPhase[]>(["scrape", "enrich", "ipc_score"]);

  const { user } = useAuth();
  const { data: temContaDeEnvio } = useContaDeEnvio(!isDemoMode);

  const { data: workflows = [], isLoading, error: workflowsError, refetch } = useQuery({
    queryKey: ["workflows", isDemoMode, activeOrgId],
    queryFn: isDemoMode
      ? () => DEMO_WORKFLOWS as unknown as Workflow[]
      : async () => {
          try { return await workflowApi.list(); } catch (err) {
            avisarNoConsole("query", "[WorkflowsView] list via engine falhou, usando fallback direto:", err);
                const { data, error } = await db.from("workflows").select("*, workflow_runs(id, status, started_at, completed_at, waiting_until, results)").order("created_at", { ascending: false });
            if (error) throw error;
            return (data ?? []) as unknown as Workflow[];
          }
        },
    refetchInterval: 15000,
    retry: 1,
    enabled: isDemoMode || !!activeOrgId,
  });

  const createMutation = useMutation({
    mutationFn: async (data: Parameters<typeof workflowApi.create>[0]) => {
      try {
        return await workflowApi.create(data);
      } catch (err) {
        // Fallback direto no banco (RLS injeta org/user_id). Mantido para que
        // uma indisponibilidade do engine não impeça criar o workflow — mas
        // nunca em silêncio: o motivo fica no console.
        avisarNoConsole("query", "[WorkflowsView] create via engine falhou, usando fallback direto:", err);
        const { data: row, error } = await db.from("workflows").insert({ name: data.name, description: data.description, status: "active", steps: data.steps as unknown as Json, config: data.config as unknown as Json }).select().single();
        if (error) throw error;
        return row as unknown as Workflow;
      }
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["workflows", isDemoMode] }); toast({ title: "Workflow criado!" }); setCreateOpen(false); },
    onError: (err) => { toast({ title: "Erro", description: err.message, variant: "destructive" }); },
  });

  const scheduleMutation = useMutation({
    mutationFn: async ({ id, minutos }: { id: string; minutos: number | null }) => {
      try { await workflowApi.updateSchedule(id, minutos); } catch (err) {
        avisarNoConsole("query", "[WorkflowsView] agenda via engine falhou, gravando direto na config:", err);
        const atual = workflows.find((w) => w.id === id)?.config ?? {};
        const config = { ...(atual as Record<string, unknown>) };
        if (minutos === null) delete config.schedule_minutes; else config.schedule_minutes = minutos;
        const { data, error } = await db
          .from("workflows")
          .update({ config: config as Json })
          .eq("id", id)
          .select("id");
        if (error) throw error;
        exigirLinhaGravada(data, "Você não tem permissão para alterar a agenda deste workflow.");
      }
    },
    onSuccess: (_r, { minutos }) => {
      queryClient.invalidateQueries({ queryKey: ["workflows", isDemoMode] });
      toast({
        title: "Agenda atualizada",
        description: minutos === 0
          ? "O workflow agora só roda quando você clicar em Executar Agora."
          : minutos === null
            ? "O workflow voltou à periodicidade padrão (a cada 6 horas)."
            : `O workflow roda automaticamente a cada ${minutos} minutos.`,
      });
    },
    onError: (err: Error) => toast({ title: "Erro ao salvar a agenda", description: err.message, variant: "destructive" }),
  });

  /** Gatilhos por evento (item E3). O engine grava no config e o card relê. */
  const triggersMutation = useMutation({
    mutationFn: async ({ id, gatilhos }: { id: string; gatilhos: GatilhoDeWorkflow[] }) => {
      try {
        await workflowApi.updateTriggers(id, gatilhos);
      } catch (err) {
        // Mesmo motivo do fallback da agenda: indisponibilidade do engine não
        // pode impedir de salvar um gatilho já configurado pelo usuário.
        avisarNoConsole("query", "[WorkflowsView] gatilhos via engine falhou, gravando direto na config:", err);
        const atual = workflows.find((w) => w.id === id)?.config ?? {};
        const config = { ...(atual as Record<string, unknown>) };
        if (gatilhos.length === 0) delete config.triggers;
        else config.triggers = gatilhos;
        const { data, error } = await db
          .from("workflows")
          .update({ config: config as Json })
          .eq("id", id)
          .select("id");
        if (error) throw error;
        exigirLinhaGravada(data, "Você não tem permissão para alterar os gatilhos deste workflow.");
      }
    },
    onSuccess: (_r, { gatilhos }) => {
      queryClient.invalidateQueries({ queryKey: ["workflows", isDemoMode] });
      toast({
        title: "Gatilhos atualizados",
        description: gatilhos.length === 0
          ? "O workflow voltou a rodar só pela agenda ou pelo clique."
          : `O workflow agora roda em ${gatilhos.length} evento(s).`,
      });
    },
    onError: (err: Error) => toast({ title: "Erro ao salvar os gatilhos", description: err.message, variant: "destructive" }),
  });

  const runMutation = useMutation({
    mutationFn: (workflowId: string) => workflowApi.run(workflowId),
    onSuccess: (result) => { queryClient.invalidateQueries({ queryKey: ["workflows", isDemoMode] }); const s = result.results?.summary; toast({ title: "Workflow executado!", description: s ? `${s.total_companies} processadas, ${s.qualified} qualificadas` : "Concluído." }); },
    onError: (err) => { toast({ title: "Erro ao executar", description: err.message, variant: "destructive" }); },
  });

  const toggleMutation = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      try { await workflowApi.toggleStatus(id, status); } catch (err) {
        avisarNoConsole("query", "[WorkflowsView] toggle via engine falhou, usando fallback direto:", err);
        const { data, error } = await db
          .from("workflows")
          .update({ status: status as Tables<"workflows">["status"] })
          .eq("id", id)
          .select("id");
        if (error) throw error;
        exigirLinhaGravada(data, "Você não tem permissão para ligar ou desligar este fluxo.");
      }
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["workflows", isDemoMode] }); },
    onError: (err: Error) => toast({ title: "Erro ao ligar ou desligar o fluxo", description: err.message, variant: "destructive" }),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      try { await workflowApi.delete(id); } catch (err) {
        avisarNoConsole("query", "[WorkflowsView] delete via engine falhou, usando fallback direto:", err);
        const { data, error } = await db.from("workflows").delete().eq("id", id).select("id");
        if (error) throw error;
        exigirLinhaGravada(data, "Você não tem permissão para remover este workflow.");
      }
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["workflows", isDemoMode] }); toast({ title: "Workflow removido" }); },
    onError: (err: Error) => toast({ title: "Erro ao remover o workflow", description: err.message, variant: "destructive" }),
  });

  const selectedSteps = defaultSteps.filter(s => !s.phase || enabledPhases.includes(s.phase));

  const handleCreate = () => {
    if (!newName.trim()) return;
    if (createMode === "advanced") {
      if (advancedSteps.length === 0) return;
      createMutation.mutate({ name: newName.trim(), description: newDescription.trim(), steps: advancedSteps, config: {} });
      return;
    }
    if (enabledPhases.length === 0) return;
    createMutation.mutate({ name: newName.trim(), description: newDescription.trim(), steps: selectedSteps, config: { keywords: keywords.split(",").map(k => k.trim()).filter(Boolean), radius, email: extractEmail, depth: 1, lang: "pt" } });
  };

  const activeCount = workflows.filter(w => w.status === "active").length;
  const totalProcessed = workflows.reduce((a, w) => a + (w.leads_processed || 0), 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-2xl font-bold text-foreground">Workflows de Automação</h2>
          <p className="text-sm text-muted-foreground mt-1">{activeCount} ativos — {totalProcessed.toLocaleString("pt-BR")} leads processados</p>
        </div>
        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          {canCreate && <DialogTrigger asChild><Button className="gap-2"><Plus className="h-4 w-4" /> Novo Workflow</Button></DialogTrigger>}
          <DialogContent className="bg-card border-border/50 max-w-lg">
            <DialogHeader><DialogTitle className="flex items-center gap-2"><Zap className="h-5 w-5 text-primary" /> Novo Workflow Automático</DialogTitle></DialogHeader>
            <div className="space-y-4 mt-2 max-h-[70vh] overflow-y-auto pr-1">
              {/* Modo toggle */}
              <div className="flex items-center gap-2 rounded-md border border-border/50 p-1">
                <Button size="sm" variant={createMode === "simple" ? "secondary" : "ghost"} className="flex-1 text-xs h-7" onClick={() => setCreateMode("simple")}>Simples</Button>
                <Button size="sm" variant={createMode === "advanced" ? "secondary" : "ghost"} className="flex-1 text-xs h-7" onClick={() => setCreateMode("advanced")}>Editor Avançado</Button>
              </div>

              <div className="grid grid-cols-1 gap-2">
                <div className="space-y-1"><Label className="text-xs text-muted-foreground">Nome</Label><Input value={newName} onChange={e => setNewName(e.target.value)} className="h-9 text-sm" /></div>
                <div className="space-y-1"><Label className="text-xs text-muted-foreground">Descrição</Label><Input value={newDescription} onChange={e => setNewDescription(e.target.value)} className="h-9 text-sm" /></div>
              </div>

              {createMode === "simple" ? (
                <>
                  <StepProgress steps={selectedSteps.map(s => s.label)} currentStep={createMutation.isPending ? selectedSteps.length : 0} className="py-2" />
                  <div className="flex items-center gap-2 overflow-x-auto pb-2">
                    {selectedSteps.map((step, i) => (
                      <div key={step.id} className="flex items-center gap-2">
                        <div className={cn("rounded-md border px-2 py-1.5 flex items-center gap-1.5 whitespace-nowrap", stepColors[step.type])}>
                          {stepIcons[step.type]}<span className="text-[10px] font-medium">{step.label}</span>
                        </div>
                        {i < selectedSteps.length - 1 && <ArrowRight className="h-3 w-3 text-muted-foreground flex-shrink-0" />}
                      </div>
                    ))}
                  </div>
                  <div className="space-y-2">
                    <Label className="text-xs text-muted-foreground">Etapas que este workflow executa</Label>
                    {phaseOptions.map(opt => (
                      <div key={opt.phase} className="flex items-center justify-between gap-3">
                        <div>
                          <p className="text-sm text-foreground">{opt.label}</p>
                          <p className="text-[10px] text-muted-foreground">{opt.hint}</p>
                        </div>
                        <Switch
                          checked={enabledPhases.includes(opt.phase)}
                          disabled={enabledPhases.length === 1 && enabledPhases.includes(opt.phase)}
                          onCheckedChange={on => setEnabledPhases(prev => on ? [...prev, opt.phase] : prev.filter(p => p !== opt.phase))}
                        />
                      </div>
                    ))}
                    {enabledPhases.length === 0 && <p className="text-[10px] text-destructive">Selecione ao menos uma etapa.</p>}
                  </div>
                  <div className="space-y-2"><Label className="text-xs text-muted-foreground">Keywords (Google Maps)</Label><Input value={keywords} onChange={e => setKeywords(e.target.value)} placeholder="restaurantes, bares, hotéis" className="h-9 text-sm" /></div>
                  <div className="space-y-2"><Label className="text-xs text-muted-foreground">Raio: {(radius / 1000).toFixed(0)}km</Label><Slider value={[radius]} onValueChange={([v]) => setRadius(v)} min={1000} max={50000} step={1000} /></div>
                  <div className="flex items-center justify-between">
                    <div><p className="text-sm text-foreground">Extrair emails</p><p className="text-[10px] text-muted-foreground">Busca emails nos sites encontrados</p></div>
                    <Switch checked={extractEmail} onCheckedChange={setExtractEmail} />
                  </div>
                </>
              ) : (
                <WorkflowEditor
                  initialSteps={advancedSteps}
                  onSave={setAdvancedSteps}
                  saving={false}
                  semContaDeEmail={temContaDeEnvio === false}
                  className="max-h-[45vh] overflow-y-auto"
                />
              )}

              <Button onClick={handleCreate} disabled={createMutation.isPending || !newName.trim() || (createMode === "simple" ? enabledPhases.length === 0 : advancedSteps.length === 0)} className="w-full gap-2">
                {createMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Zap className="h-4 w-4" />}
                {createMutation.isPending ? "Criando..." : "Criar & Ativar Workflow"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: "Ativos", value: activeCount, color: "text-success" },
          { label: "Total", value: workflows.length, color: "text-foreground" },
          { label: "Processados", value: totalProcessed.toLocaleString("pt-BR"), color: "text-primary" },
          { label: "Taxa Média", value: `${Math.round(workflows.filter(w => (w.success_rate || 0) > 0).reduce((a, w) => a + (w.success_rate || 0), 0) / Math.max(workflows.filter(w => (w.success_rate || 0) > 0).length, 1))}%`, color: "text-primary" },
        ].map(stat => (
          <div key={stat.label} className="glass rounded-lg p-3">
            <span className="text-[10px] uppercase tracking-widest text-muted-foreground">{stat.label}</span>
            <p className={`text-xl font-bold font-mono mt-1 ${stat.color}`}>{stat.value}</p>
          </div>
        ))}
      </div>

      {workflowsError ? (
        <DataError message={workflowsError.message} onRetry={() => refetch()} />
      ) : isLoading ? (
        <ViewSkeleton />
      ) : workflows.length === 0 ? (
        <div className="glass rounded-lg p-8 text-center">
          <Zap className="h-8 w-8 mx-auto mb-2 text-primary/30" />
          <p className="text-sm text-muted-foreground">Nenhum workflow criado</p>
        </div>
      ) : (
        <div className="space-y-4">
          {workflows.map((wf, i) => (
            <WorkflowCard
              key={wf.id}
              workflow={wf}
              index={i}
              // O motor usa a conta do dono da automação; a de outra pessoa não dá para afirmar.
              semContaDeEmail={temContaDeEnvio === false && !!user && wf.user_id === user.id}
              isExpanded={expandedId === wf.id}
              isRunning={runMutation.isPending}
              onToggleExpand={() => setExpandedId(expandedId === wf.id ? null : wf.id)}
              onRun={(id) => runMutation.mutate(id)}
              onToggleStatus={(id, status) => toggleMutation.mutate({ id, status })}
              onUpdateSchedule={(id, minutos) => scheduleMutation.mutate({ id, minutos })}
              onUpdateTriggers={(id, gatilhos) => triggersMutation.mutate({ id, gatilhos })}
              onDelete={(id) => void confirmarAcao(
                {
                  titulo: "Excluir esta automação?",
                  descricao: `"${workflows.find((w) => w.id === id)?.name ?? "Automação"}" deixa de rodar e o histórico dela some, sem volta.`,
                  rotulo: "Excluir automação",
                },
                () => deleteMutation.mutate(id),
              )}
              onViewRun={(runId) => { setSelectedRunId(runId); setRunDetailsOpen(true); }}
              canEdit={canEdit}
              canDelete={canDelete}
            />
          ))}
        </div>
      )}
    <JobDetailsSheet
        jobId={null}
        runId={selectedRunId}
        open={runDetailsOpen}
        onOpenChange={setRunDetailsOpen}
      />
    </div>
  );
};
