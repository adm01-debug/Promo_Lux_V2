import { useState, useEffect } from "react";
import { useAcaoDeAtalho } from "@/lib/acaoDeAtalho";
import { validateCampaign } from "@/lib/schemas/campaign";
import { dataDeInicioParaIso, dataDeInicioParaCampo, situacaoDeInicio } from "@/lib/campaign-start";
import { useDemo } from "@/contexts/demo-context";
import { useConfirmarAcao } from "@/hooks/useConfirmarAcao";
import { useUnsavedChanges } from "@/hooks/unsaved-changes-context";
import { DEMO_CAMPAIGNS } from "@/lib/demoData";
import { Mail, Plus, Play, Pause, BarChart3, Users, Clock, Trash2, Loader2, CheckCircle2, Pencil, Activity, FileText, Wand2, Inbox } from "lucide-react";
import { CampaignTrackingDrawer } from "@/components/lux/campaigns/CampaignTrackingDrawer";
import { CampaignRecipientsDrawer } from "@/components/lux/campaigns/CampaignRecipientsDrawer";
import { EmailTemplatesTab } from "@/components/lux/campaigns/EmailTemplatesTab";
import { BulkEmailWriter } from "@/components/lux/campaigns/BulkEmailWriter";
import { CampaignMessagesDrawer } from "@/components/lux/campaigns/CampaignMessagesDrawer";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { DESCRICAO_VISIBILIDADE, VISIBILIDADES, normalizarVisibilidade, ROTULO_VISIBILIDADE } from "@/lib/visibility";
import { SeloVisibilidade } from "@/components/lux/SeloVisibilidade";
import { EmptyState } from "@/components/lux/EmptyState";
import { DataError } from "@/components/lux/DataError";
import { useQuery, useMutation, useMutationState, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { db } from "@/integrations/supabase/withOrg";
import { exigirLinhaGravada } from "@/lib/write-guard";
import { toast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/auth-context";
import { useActiveOrganization } from "@/contexts/active-org-context";
import { useCan } from "@/hooks/usePermissions";
import type { Tables } from "@/integrations/supabase/types";
import { motion } from "framer-motion";

import { checkCampaignTransition, checkCampaignActivation, campaignToggleAction, type CampaignStatus } from "@/lib/campaigns";

const statusConfig: Record<CampaignStatus, { label: string; color: string; icon: React.ReactNode }> = {
  active: { label: "Ativa", color: "bg-success/20 text-success border-success/30", icon: <Play className="h-3 w-3" /> },
  paused: { label: "Pausada", color: "bg-warning/20 text-warning border-warning/30", icon: <Pause className="h-3 w-3" /> },
  draft: { label: "Rascunho", color: "bg-muted text-muted-foreground border-border", icon: <Clock className="h-3 w-3" /> },
  completed: { label: "Concluída", color: "bg-primary/20 text-primary border-primary/30", icon: <CheckCircle2 className="h-3 w-3" /> },
};

import { CampaignFormFields, type SequenceStep, type AbConfig, type SendWindowConfig } from "@/components/lux/campaigns/CampaignFormFields";

const defaultSequence: SequenceStep[] = [
  { id: "s1", type: "email", label: "Email inicial" },
  { id: "s2", type: "wait", label: "Aguardar 3 dias" },
  { id: "s3", type: "email", label: "Follow-up" },
  { id: "s4", type: "wait", label: "Aguardar 5 dias" },
  { id: "s5", type: "email", label: "Último contato" },
];

const defaultAb: AbConfig = { enabled: false, minSample: 20, metric: "reply" };

// C6 — janela de envio; começa desligada, igual ao padrão do banco.
const defaultJanela: SendWindowConfig = { enabled: false, startHour: 8, endHour: 18, days: [1, 2, 3, 4, 5] };

/**
 * O trigger `trg_campaigns_status_transicao` recusa no banco a transicao que
 * reiniciaria o disparo (etapa 108). A mensagem dele e' tecnica; aqui vira o
 * texto que o operador entende. Qualquer outro erro passa igual.
 */
function mensagemDeTransicao(mensagem: string): string {
  if (!mensagem.includes("transicao_invalida")) return mensagem;
  return "Campanha concluida nao volta a ativa. Para disparar de novo, duplique a campanha.";
}


export const CampaignsView = () => {
  const { isDemoMode } = useDemo();
  const { activeOrgId } = useActiveOrganization();
  const { user } = useAuth();
  const canCreate = useCan("campaigns", "create");
  const canEdit = useCan("campaigns", "edit");
  const canDelete = useCan("campaigns", "delete");
  const confirmarAcao = useConfirmarAcao();
  const queryClient = useQueryClient();
  const { setHasUnsavedChanges, confirmNavigation } = useUnsavedChanges();
  const [createOpen, setCreateOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editingCampaign, setEditingCampaign] = useState<Tables<"campaigns"> | null>(null);
  const [trackingCampaign, setTrackingCampaign] = useState<Tables<"campaigns"> | null>(null);
  const [writerCampaign, setWriterCampaign] = useState<Tables<"campaigns"> | null>(null);
  const [recipientsCampaign, setRecipientsCampaign] = useState<Tables<"campaigns"> | null>(null);
  const [messagesCampaign, setMessagesCampaign] = useState<Tables<"campaigns"> | null>(null);

  const [formName, setFormName] = useState("");
  const [formStartDate, setFormStartDate] = useState("");
  const [formProspects, setFormProspects] = useState("50");
  const [formSequence, setFormSequence] = useState<SequenceStep[]>(defaultSequence);
  const [formAb, setFormAb] = useState<AbConfig>(defaultAb);
  const [formJanela, setFormJanela] = useState<SendWindowConfig>(defaultJanela);
  const [formVisibilidade, setFormVisibilidade] = useState<string>("org");
  const [dirty, setDirty] = useState(false);
  const [view, setView] = useState<"campanhas" | "templates">("campanhas");

  // A-090: "Nova Campanha" na paleta de comandos (Ctrl+K) abre este formulário.
  useAcaoDeAtalho("campaigns", "novo", () => { if (canCreate) setCreateOpen(true); });

  const resetForm = () => {
    setFormName("");
    setFormProspects("50");
    setFormSequence([...defaultSequence]);
    setFormAb({ ...defaultAb });
    setFormJanela({ ...defaultJanela });
    setFormStartDate("");
    setFormVisibilidade("org");
    setDirty(false);
  };


  // Sync dirty flag with global guard while a form dialog is open
  useEffect(() => {
    setHasUnsavedChanges((createOpen || editOpen) && dirty);
    return () => setHasUnsavedChanges(false);
  }, [createOpen, editOpen, dirty, setHasUnsavedChanges]);

  const guardedCloseCreate = (next: boolean) => {
    if (!next && dirty) {
      confirmNavigation(() => { setDirty(false); setCreateOpen(false); resetForm(); });
      return;
    }
    setCreateOpen(next);
    if (!next) resetForm();
  };

  const guardedCloseEdit = (next: boolean) => {
    if (!next && dirty) {
      confirmNavigation(() => { setDirty(false); setEditOpen(false); setEditingCampaign(null); resetForm(); });
      return;
    }
    setEditOpen(next);
    if (!next) { setEditingCampaign(null); resetForm(); }
  };

  // A chave leva a organização: sem ela, trocar de org mostrava a lista da org
  // anterior até o cache expirar (G1-2).
  const { data: campaigns = [], isLoading, error: campaignsError, refetch } = useQuery({
    queryKey: ["campaigns", isDemoMode, activeOrgId],
    queryFn: isDemoMode
      ? () => DEMO_CAMPAIGNS as unknown as Tables<"campaigns">[]
      : async () => {
          const { data, error } = await db
            .from("campaigns")
            .select("*")
            .order("created_at", { ascending: false });
          if (error) throw error;
          return data ?? [];
        },
    refetchInterval: 15_000,
    retry: 2,
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      const result = validateCampaign({ name: formName, prospects: parseInt(formProspects) || 0 });
      if (!result.success) {
        const msg = Object.values(result.errors)[0];
        throw new Error(msg);
      }
      const { error } = await db.from("campaigns").insert({
        user_id: user?.id,
        name: formName.trim(),
        prospects: parseInt(formProspects) || 50,
        status: "draft",
        start_date: dataDeInicioParaIso(formStartDate),
        sequence: formSequence,
        ab_test_enabled: formAb.enabled,
        ab_min_sample: formAb.minSample,
        ab_winner_metric: formAb.metric,
        send_window_enabled: formJanela.enabled,
        send_window_start: formJanela.startHour,
        send_window_end: formJanela.endHour,
        send_window_days: formJanela.days,
        visibility: normalizarVisibilidade(formVisibilidade),
      });
      if (error) throw error;

    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["campaigns", isDemoMode, activeOrgId] });
      toast({ title: "Campanha criada!" });
      setDirty(false);
      setCreateOpen(false);
      resetForm();
    },
    onError: (err) => toast({ title: "Erro", description: err.message, variant: "destructive" }),
  });

  const updateMutation = useMutation({
    mutationFn: async () => {
      if (!editingCampaign) return;
      const { data, error } = await db.from("campaigns").update({
        name: formName.trim(),
        prospects: parseInt(formProspects) || 50,
        start_date: dataDeInicioParaIso(formStartDate),
        sequence: formSequence,
        ab_test_enabled: formAb.enabled,
        ab_min_sample: formAb.minSample,
        ab_winner_metric: formAb.metric,
        send_window_enabled: formJanela.enabled,
        send_window_start: formJanela.startHour,
        send_window_end: formJanela.endHour,
        send_window_days: formJanela.days,
        visibility: normalizarVisibilidade(formVisibilidade),
      }).eq("id", editingCampaign.id).select("id");
      if (error) throw error;
      exigirLinhaGravada(data, "Você não tem permissão para editar esta campanha.");

    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["campaigns", isDemoMode, activeOrgId] });
      toast({ title: "Campanha atualizada!" });
      setDirty(false);
      setEditOpen(false);
      setEditingCampaign(null);
      resetForm();
    },
    onError: (err) => toast({ title: "Erro ao atualizar", description: err.message, variant: "destructive" }),
  });

  const toggleMutation = useMutation({
    mutationFn: async ({ id, status, sequence }: { id: string; status: string; sequence: unknown; start_date: string | null }) => {
      const action = campaignToggleAction(status);
      if (!action) {
        throw new Error("Campanha concluida nao volta a ativa. Para disparar de novo, duplique a campanha.");
      }
      const check = checkCampaignTransition(status, action.next);
      if (!check.allowed) throw new Error(check.reason);
      if (action.next === "active") {
        const ativacao = checkCampaignActivation(sequence);
        if (!ativacao.allowed) throw new Error(ativacao.reason);
      }
      const { data, error } = await db
        .from("campaigns")
        .update({ status: action.next })
        .eq("id", id)
        .select("id");
      if (error) throw new Error(mensagemDeTransicao(error.message));
      exigirLinhaGravada(data, "Você não tem permissão para mudar o status desta campanha.");
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["campaigns", isDemoMode, activeOrgId] });
      const action = variables.status === "active" ? "pausada" : "ativada";
      // Campanha com data de inicio futura fica ativa mas so dispara naquele dia
      // (filtro `start_date` em campaign-dispatch). Sem o aviso, "ativada" parecia
      // dizer que o envio ja tinha comecado.
      const agendada = variables.status !== "active" && situacaoDeInicio(variables.start_date) === "agendada";
      toast({
        title: `Campanha ${action}`,
        ...(agendada
          ? {
              description: `Agendada para ${new Date(variables.start_date!).toLocaleDateString("pt-BR")} — o disparo começa nessa data.`,
            }
          : {}),
      });
    },
    onError: (err: Error) => toast({ title: "Erro ao alternar status", description: err.message, variant: "destructive" }),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { data, error } = await db.from("campaigns").delete().eq("id", id).select("id");
      if (error) throw error;
      exigirLinhaGravada(data, "Você não tem permissão para excluir esta campanha.");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["campaigns", isDemoMode, activeOrgId] });
      toast({ title: "Campanha removida" });
    },
    onError: (err: Error) => toast({ title: "Erro ao remover a campanha", description: err.message, variant: "destructive" }),
  });

  const dispatchMutation = useMutation({
    mutationKey: ["campaign-dispatch"],
    mutationFn: async (campaignId: string) => {
      const { data, error } = await supabase.functions.invoke("campaign-dispatch", {
        body: { campaign_id: campaignId },
      });
      if (error) throw error;
      return data as { results?: Array<{ sent?: number; failed?: number; reason?: string }> };
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["campaigns", isDemoMode, activeOrgId] });
      const r = data?.results?.[0];
      if (r?.reason && !r.sent) {
        toast({ title: "Nada enviado", description: r.reason === "no active email account for organization" ? "Conecte uma conta de e-mail nas Integrações." : "Sem destinatários pendentes." });
      } else {
        toast({ title: "Envio disparado", description: `${r?.sent ?? 0} enviados · ${r?.failed ?? 0} falhas` });
      }
    },
    onError: (err: Error) => toast({ title: "Erro no envio", description: err.message, variant: "destructive" }),
  });

  // `dispatchMutation.variables` só guarda o último clique; com dois envios em
  // andamento, o primeiro pareceria livre de novo.
  const enviando = useMutationState({
    filters: { mutationKey: ["campaign-dispatch"], status: "pending" },
    select: (m) => m.state.variables as string,
  });

  const enviarAgora = async (campaign: Tables<"campaigns">) => {
    const { count, error } = await db
      .from("campaign_recipients")
      .select("id", { count: "exact", head: true })
      .eq("campaign_id", campaign.id)
      .is("sequence_completed_at", null)
      .in("status", ["pending", "queued"])
      .lte("next_action_at", new Date().toISOString());
    if (error) {
      toast({ title: "Erro no envio", description: error.message, variant: "destructive" });
      return;
    }
    await confirmarAcao(
      {
        titulo: "Enviar esta campanha agora?",
        descricao: `"${campaign.name}" tem ${count ?? 0} destinatário(s) aguardando envio. E-mail enviado não volta.`,
        rotulo: "Enviar agora",
      },
      () => dispatchMutation.mutate(campaign.id),
    );
  };

  const openEdit = (campaign: Tables<"campaigns">) => {
    setEditingCampaign(campaign);
    setFormName(campaign.name);
    setFormVisibilidade(normalizarVisibilidade(campaign.visibility));
    setFormProspects(String(campaign.prospects));
    setFormStartDate(dataDeInicioParaCampo(campaign.start_date));
    const seq = Array.isArray(campaign.sequence) ? campaign.sequence as SequenceStep[] : defaultSequence;
    setFormSequence(seq);
    setFormAb({
      enabled: campaign.ab_test_enabled ?? false,
      minSample: campaign.ab_min_sample ?? 20,
      metric: (campaign.ab_winner_metric as AbConfig["metric"]) ?? "reply",
    });
    setFormJanela({
      enabled: campaign.send_window_enabled ?? false,
      startHour: campaign.send_window_start ?? defaultJanela.startHour,
      endHour: campaign.send_window_end ?? defaultJanela.endHour,
      days: Array.isArray(campaign.send_window_days) && campaign.send_window_days.length > 0
        ? campaign.send_window_days.map(Number)
        : [...defaultJanela.days],
    });
    setDirty(false);
    setEditOpen(true);
  };


  const activeCount = campaigns.filter((c) => c.status === "active").length;
  const totalSent = campaigns.reduce((a, c) => a + (c.sent || 0), 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Mail className="h-6 w-6 text-primary" />
            Campanhas de Outreach
          </h2>
          <p className="text-sm text-muted-foreground mt-1">
            {activeCount} ativas — {totalSent} emails enviados
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
        <div className="inline-flex h-10 items-center rounded-lg border border-border p-0.5">
          <Button
            size="sm"
            variant={view === "campanhas" ? "secondary" : "ghost"}
            aria-pressed={view === "campanhas"}
            onClick={() => setView("campanhas")}
            className="h-8 gap-1.5 text-xs"
          >
            <Mail className="h-3.5 w-3.5" /> Campanhas
          </Button>
          <Button
            size="sm"
            variant={view === "templates" ? "secondary" : "ghost"}
            aria-pressed={view === "templates"}
            onClick={() => setView("templates")}
            className="h-8 gap-1.5 text-xs"
          >
            <FileText className="h-3.5 w-3.5" /> Templates
          </Button>
        </div>
        <Dialog open={createOpen} onOpenChange={guardedCloseCreate}>
          {canCreate && (
            <DialogTrigger asChild>
              <Button className="gap-2"><Plus className="h-4 w-4" /> Nova Campanha</Button>
            </DialogTrigger>
          )}
          <DialogContent className="bg-card border-border/50">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Mail className="h-5 w-5 text-primary" /> Nova Campanha
              </DialogTitle>
            </DialogHeader>
            <div>
              <Label className="text-xs">Visibilidade</Label>
              <Select value={formVisibilidade} onValueChange={(v) => { setFormVisibilidade(v); setDirty(true); }}>
                <SelectTrigger className="mt-1 h-9 text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {VISIBILIDADES.map((v) => (
                    <SelectItem key={v} value={v}>{ROTULO_VISIBILIDADE[v]}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-[11px] text-muted-foreground mt-1">
                {DESCRICAO_VISIBILIDADE[normalizarVisibilidade(formVisibilidade)]}
              </p>
            </div>
            <CampaignFormFields
              name={formName} setName={(v) => { setFormName(v); setDirty(true); }}
              prospects={formProspects} setProspects={(v) => { setFormProspects(v); setDirty(true); }}
              sequence={formSequence} setSequence={(v) => { setFormSequence(v); setDirty(true); }}
              ab={formAb} setAb={(v) => { setFormAb(v); setDirty(true); }}
              sendWindow={formJanela} setSendWindow={(v) => { setFormJanela(v); setDirty(true); }}
              startDate={formStartDate} setStartDate={(v) => { setFormStartDate(v); setDirty(true); }}
            />

            <Button onClick={() => createMutation.mutate()} disabled={createMutation.isPending || !formName.trim()} className="w-full gap-2">
              {createMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />}
              Criar Campanha
            </Button>
          </DialogContent>
        </Dialog>
        </div>
      </div>

      {/* Edit Dialog */}
      <Dialog open={editOpen} onOpenChange={guardedCloseEdit}>
        <DialogContent className="bg-card border-border/50">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Pencil className="h-5 w-5 text-primary" /> Editar Campanha
            </DialogTitle>
          </DialogHeader>          <div>
            <Label className="text-xs">Visibilidade</Label>
            <Select value={formVisibilidade} onValueChange={(v) => { setFormVisibilidade(v); setDirty(true); }}>
              <SelectTrigger className="mt-1 h-9 text-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {VISIBILIDADES.map((v) => (
                  <SelectItem key={v} value={v}>{ROTULO_VISIBILIDADE[v]}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-[11px] text-muted-foreground mt-1">
              {DESCRICAO_VISIBILIDADE[normalizarVisibilidade(formVisibilidade)]}
            </p>
          </div>
          <CampaignFormFields

            name={formName} setName={(v) => { setFormName(v); setDirty(true); }}
            prospects={formProspects} setProspects={(v) => { setFormProspects(v); setDirty(true); }}
            sequence={formSequence} setSequence={(v) => { setFormSequence(v); setDirty(true); }}
            ab={formAb} setAb={(v) => { setFormAb(v); setDirty(true); }}
            sendWindow={formJanela} setSendWindow={(v) => { setFormJanela(v); setDirty(true); }}
            startDate={formStartDate} setStartDate={(v) => { setFormStartDate(v); setDirty(true); }}
            isEdit

          />
          <Button onClick={() => updateMutation.mutate()} disabled={updateMutation.isPending || !formName.trim()} className="w-full gap-2">
            {updateMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Pencil className="h-4 w-4" />}
            Salvar Alterações
          </Button>
        </DialogContent>
      </Dialog>

      {view === "templates" ? (
        <EmailTemplatesTab />
      ) : (
        <>
      {/* Quick stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: "Campanhas", value: campaigns.length, color: "text-foreground" },
          { label: "Ativas", value: activeCount, color: "text-success" },
          { label: "Enviados", value: totalSent, color: "text-primary" },
          { label: "Reuniões", value: campaigns.reduce((a, c) => a + (c.meetings || 0), 0), color: "text-primary" },
        ].map((stat) => (
          <div key={stat.label} className="glass rounded-lg p-3">
            <span className="text-[10px] uppercase tracking-widest text-muted-foreground">{stat.label}</span>
            <p className={`text-xl font-bold font-mono mt-1 ${stat.color}`}>{stat.value}</p>
          </div>
        ))}
      </div>

      {/* Campaign list */}
      {campaignsError ? (
        <DataError message={campaignsError.message} onRetry={() => refetch()} />
      ) : isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-32 w-full rounded-lg" />)}
        </div>
      ) : campaigns.length === 0 ? (
        <div className="glass rounded-lg overflow-hidden">
          <EmptyState
            icon={Mail}
            title="Nenhuma campanha criada"
            description="Crie sua primeira campanha de outreach para engajar prospects."
            actionLabel={canCreate ? "Criar campanha" : undefined}
            onAction={canCreate ? () => setCreateOpen(true) : undefined}
          />
        </div>
      ) : (
        <div className="space-y-4">
          {campaigns.map((campaign, i) => {
            const status = statusConfig[(campaign.status as CampaignStatus) || "draft"] || statusConfig.draft;
            const openRate = campaign.sent > 0 ? Math.round((campaign.opened / campaign.sent) * 100) : 0;
            const replyRate = campaign.sent > 0 ? Math.round((campaign.replied / campaign.sent) * 100) : 0;

            return (
              <motion.div
                key={campaign.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.06 }}
                className="glass rounded-lg p-5 space-y-4"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-semibold text-foreground text-sm">{campaign.name}</h3>
                      <Badge variant="outline" className={`text-xs gap-1 ${status.color}`}>
                        {status.icon} {status.label}
                      </Badge>
                      <SeloVisibilidade visibility={campaign.visibility} />
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {campaign.prospects} prospects · Criada em {new Date(campaign.created_at).toLocaleDateString("pt-BR")}
                    </div>
                    <div className="text-xs text-muted-foreground mt-0.5">
                      {situacaoDeInicio(campaign.start_date) === "sem-data"
                        ? "Sem data de início"
                        : `${situacaoDeInicio(campaign.start_date) === "agendada" ? "Agendada para" : "Iniciada em"} ${new Date(campaign.start_date!).toLocaleDateString("pt-BR")}`}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    {canEdit && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="gap-1 text-xs h-8"
                        onClick={() => openEdit(campaign)}
                      >
                        <Pencil className="h-3 w-3" /> Editar
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="outline"
                      className="gap-1 text-xs h-8"
                      onClick={() => setRecipientsCampaign(campaign)}
                    >
                      <Users className="h-3 w-3" /> Destinatários
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="gap-1 text-xs h-8"
                      onClick={() => setTrackingCampaign(campaign)}
                    >
                      <Activity className="h-3 w-3" /> Tracking
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="gap-1 text-xs h-8"
                      onClick={() => setMessagesCampaign(campaign)}
                    >
                      <Inbox className="h-3 w-3" /> Mensagens
                    </Button>                    {canEdit && !isDemoMode && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="gap-1 text-xs h-8"
                        onClick={() => setWriterCampaign(campaign)}
                      >
                        <Wand2 className="h-3 w-3" /> E-mails em lote
                      </Button>
                    )}
                    {canEdit && campaignToggleAction(campaign.status) && <Button
                      size="sm"
                      variant="outline"
                      className="gap-1 text-xs h-8"
                      onClick={() => toggleMutation.mutate({ id: campaign.id, status: campaign.status, sequence: campaign.sequence, start_date: campaign.start_date })}
                    >
                      {campaign.status === "active" ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                      {campaign.status === "active" ? "Pausar" : "Ativar"}
                    </Button>}
                    {canEdit && campaign.status === "active" && !isDemoMode && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="gap-1 text-xs h-8"
                        onClick={() => void enviarAgora(campaign)}
                        disabled={enviando.includes(campaign.id)}
                      >
                        {enviando.includes(campaign.id) ? <Loader2 className="h-3 w-3 animate-spin" /> : <Mail className="h-3 w-3" />}
                        Enviar agora
                      </Button>
                    )}
                    {canDelete && (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-destructive hover:text-destructive h-8"
                        onClick={() =>
                          void confirmarAcao(
                            {
                              titulo: "Excluir esta campanha?",
                              descricao: `"${campaign.name}" sai da lista com as métricas e os disparos registrados. Não há como desfazer.`,
                              rotulo: "Excluir campanha",
                            },
                            () => deleteMutation.mutate(campaign.id),
                          )
                        }
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
                </div>

                {/* Metrics */}
                <div className="grid grid-cols-4 gap-3">
                  {[
                    { label: "Enviados", value: campaign.sent, icon: <Mail className="h-3 w-3" /> },
                    { label: "Abertos", value: `${openRate}%`, icon: <BarChart3 className="h-3 w-3" /> },
                    { label: "Respondidos", value: `${replyRate}%`, icon: <Users className="h-3 w-3" /> },
                    { label: "Reuniões", value: campaign.meetings, icon: <CheckCircle2 className="h-3 w-3" /> },
                  ].map((m) => (
                    <div key={m.label} className="text-center">
                      <div className="flex items-center justify-center gap-1 text-muted-foreground mb-1">{m.icon}<span className="text-[10px]">{m.label}</span></div>
                      <p className="font-mono font-bold text-foreground">{m.value}</p>
                    </div>
                  ))}
                </div>

                {campaign.sent > 0 && (
                  <div className="space-y-1">
                    <div className="flex justify-between text-[10px] text-muted-foreground">
                      <span>Progresso de envio</span>
                      <span>{campaign.sent}/{campaign.prospects}</span>
                    </div>
                    <Progress value={(campaign.sent / campaign.prospects) * 100} className="h-1.5" />
                  </div>
                )}
              </motion.div>
            );
          })}
        </div>
      )}
        </>
      )}

      <CampaignTrackingDrawer
        campaignId={trackingCampaign?.id ?? null}
        campaignName={trackingCampaign?.name ?? ""}
        open={!!trackingCampaign}
        onOpenChange={(v) => { if (!v) setTrackingCampaign(null); }}
      />

      <CampaignRecipientsDrawer
        campaign={recipientsCampaign}
        canEdit={canEdit}
        onClose={() => setRecipientsCampaign(null)}
      />

      <CampaignMessagesDrawer
        campaign={messagesCampaign}
        onClose={() => setMessagesCampaign(null)}
      />

      <BulkEmailWriter
        campaignId={writerCampaign?.id ?? ""}
        campaignName={writerCampaign?.name ?? ""}
        open={!!writerCampaign}
        onOpenChange={(v) => { if (!v) setWriterCampaign(null); }}
      />
    </div>
  );
};