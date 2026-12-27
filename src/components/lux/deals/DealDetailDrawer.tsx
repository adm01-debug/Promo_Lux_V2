import { useRef, useState, useMemo } from "react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Trash2, Phone, Mail as MailIcon, Calendar as CalIcon, FileText, Activity, Brain, Loader2, Mic, UserPlus, X, ChevronDown, Sparkles } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { useDeals, useDealActivities, useDealStages, type Deal, type DealActivity } from "@/hooks/useDeals";
import { useRecommendedContent } from "@/hooks/useRecommendedContent";
import { useDemo } from "@/contexts/demo-context";
import { useLostReasons } from "@/hooks/useLostReasons";
import { useConfirm } from "@/hooks/confirm-context";
import { checkStageTransition } from "@/lib/deal-stages";
import { toast } from "@/lib/aviso";
import { DealTasksPanel } from "./DealTasksPanel";
import { DataError } from "@/components/lux/DataError";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import {
  ACCEPT_DE_AUDIO,
  arrayBufferParaBase64,
  lerTalkRatio,
  lerTranscricao,
  validarArquivoDeAudio,
} from "@/lib/audio-ligacao";

interface Props {
  deal: Deal | null;
  open: boolean;
  onOpenChange: (o: boolean) => void;
}

const TYPE_ICONS: Record<DealActivity["type"], React.ElementType> = {
  note: FileText, call: Phone, email: MailIcon, meeting: CalIcon, stage_change: Activity, system: Activity, linkedin: UserPlus, conversation_intel: Brain,
};

const SENTIMENT_COLORS: Record<string, string> = {
  positive: "default", neutral: "secondary", negative: "destructive",
};

export function DealDetailDrawer({ deal, open, onOpenChange }: Props) {
  const { isDemoMode } = useDemo();
  const { updateDeal, deleteDeal } = useDeals();
  const { data: stages = [] } = useDealStages();
  const { reasons } = useLostReasons();
  const lostStage = stages.find((s) => s.id === deal?.stage_id)?.type === "lost";
  const {
    data: activities = [], isLoading: carregandoAtividades, isError: atividadesFalharam,
    refetch: recarregarAtividades, addActivity,
  } = useDealActivities(deal?.id ?? null);
  const etapaAtual = stages.find((s) => s.id === deal?.stage_id);
  // Contrato de entrada memoizado: sem isto o cálculo de recomendação roda a
  // cada render (o objeto literal muda de identidade sempre).
  const alvoDoConteudo = useMemo(
    () =>
      deal
        ? {
            stageKind: etapaAtual?.type ?? ("open" as const),
            stageProbability: etapaAtual?.probability ?? 0,
            value: deal.value ?? 0,
            priority: deal.priority,
            tags: deal.tags ?? [],
          }
        : null,
    [deal, etapaAtual?.type, etapaAtual?.probability],
  );
  const { recomendacoes } = useRecommendedContent(alvoDoConteudo);
  const confirm = useConfirm();
  const qc = useQueryClient();
  const [actType, setActType] = useState<DealActivity["type"]>("note");
  const [actText, setActText] = useState("");
  const [intelResult, setIntelResult] = useState<Record<string, unknown> | null>(null);
  const [audioLigacao, setAudioLigacao] = useState<{ nome: string; mime: string; base64: string } | null>(null);
  const [transcricaoAberta, setTranscricaoAberta] = useState(false);
  const inputAudioRef = useRef<HTMLInputElement>(null);

  const escolherAudio = async (arquivo: File | undefined) => {
    if (!arquivo) return;
    const v = validarArquivoDeAudio(arquivo);
    if (!v.ok) {
      toast.error(v.erro);
      return;
    }
    try {
      const base64 = arrayBufferParaBase64(await arquivo.arrayBuffer());
      setAudioLigacao({ nome: arquivo.name, mime: v.mime, base64 });
    } catch {
      toast.error("Não foi possível ler o arquivo de áudio");
    }
  };

  const intelMutation = useMutation({
    mutationFn: async () => {
      if (!actText.trim() && !audioLigacao) throw new Error("Escreva o texto ou anexe o áudio da ligação");
      const { data, error } = await supabase.functions.invoke("conversation-intel", {
        body: {
          deal_id: deal!.id,
          text: actText.trim(),
          text_type: audioLigacao ? "call" : actType,
          ...(audioLigacao ? { audio_base64: audioLigacao.base64, audio_mime: audioLigacao.mime } : {}),
        },
      });
      if (error) throw error;
      return data as { analysis: Record<string, unknown>; activity_id: string };
    },
    onSuccess: (data) => {
      setIntelResult(data.analysis);
      // A análise vira uma atividade no histórico: recarrega a lista.
      qc.invalidateQueries({ queryKey: ["deal_activities", deal?.id] });
    },
    // Sem isto a falha ficava só no console: o usuário clicava e nada acontecia.
    onError: (e: Error) => {
      toast.error("Não foi possível analisar a conversa", {
        description: e.message || "Tente novamente em instantes.",
      });
    },
  });

  if (!deal) return null;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="glass overflow-y-auto w-full sm:max-w-2xl">
        <SheetHeader>
          <SheetTitle className="flex items-start justify-between gap-3">
            <Input
              defaultValue={deal.title}
              onBlur={(e) => e.target.value !== deal.title && updateDeal.mutate({ id: deal.id, title: e.target.value, version: deal.version })}
              className="text-lg font-semibold border-0 px-0 bg-transparent focus-visible:ring-0"
            />
            <Button
              size="icon" variant="ghost"
              aria-label="Excluir negócio"
              onClick={async () => {
                const ok = await confirm({
                  title: "Excluir este negócio?",
                  description: "Esta ação não pode ser desfeita. O histórico de atividades e tarefas relacionadas será perdido.",
                  confirmLabel: "Excluir",
                  variant: "destructive",
                });
                if (ok) { deleteDeal.mutate(deal.id); onOpenChange(false); }
              }}
            >
              <Trash2 className="h-4 w-4 text-destructive" />
            </Button>
          </SheetTitle>
        </SheetHeader>

        <div className="grid grid-cols-2 gap-3 mt-4">
          <div>
            <label className="text-[10px] uppercase tracking-wider text-muted-foreground">Valor</label>
            <Input
              type="number" defaultValue={deal.value ?? 0}
              onBlur={(e) => updateDeal.mutate({ id: deal.id, value: Number(e.target.value), version: deal.version })}
            />
          </div>
          <div>
            <label className="text-[10px] uppercase tracking-wider text-muted-foreground">Estágio</label>
            <Select value={deal.stage_id} onValueChange={(v) => {
              const check = checkStageTransition(stages, deal.stage_id, v);
              if (!check.allowed) {
                toast.error(check.reason ?? "Movimentação não permitida.");
                return;
              }
              updateDeal.mutate({ id: deal.id, stage_id: v, version: deal.version });
            }}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {stages.map((s) => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="text-[10px] uppercase tracking-wider text-muted-foreground">Prioridade</label>
            <Select value={deal.priority} onValueChange={(v) => updateDeal.mutate({ id: deal.id, priority: v as Deal["priority"], version: deal.version })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="low">Baixa</SelectItem>
                <SelectItem value="medium">Média</SelectItem>
                <SelectItem value="high">Alta</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="text-[10px] uppercase tracking-wider text-muted-foreground">Fech. esperado</label>
            <Input
              type="date" defaultValue={deal.expected_close_date ?? ""}
              onBlur={(e) => updateDeal.mutate({ id: deal.id, expected_close_date: e.target.value || null, version: deal.version })}
            />
          </div>
        </div>

        {lostStage && (
          <div className="mt-4 rounded-md border border-destructive/40 bg-destructive/5 p-3 space-y-2">
            <label className="text-[10px] uppercase tracking-wider text-destructive font-medium">
              Motivo da perda
            </label>
            <Select
              value={deal.lost_reason_id ?? "none"}
              onValueChange={(v) =>
                updateDeal.mutate({ id: deal.id, lost_reason_id: v === "none" ? null : v, version: deal.version })
              }
            >
              <SelectTrigger><SelectValue placeholder="Selecione o motivo" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Não informado</SelectItem>
                {reasons.filter((r) => r.active).map((r) => (
                  <SelectItem key={r.id} value={r.id}>{r.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Textarea
              placeholder="Contexto da perda (opcional)"
              defaultValue={deal.lost_notes ?? ""}
              rows={2}
              onBlur={(e) =>
                updateDeal.mutate({ id: deal.id, lost_notes: e.target.value || null, version: deal.version })
              }
            />
          </div>
        )}

        <div className="mt-4">
          <label className="text-[10px] uppercase tracking-wider text-muted-foreground">Descrição</label>
          <Textarea
            defaultValue={deal.description ?? ""} rows={3}
            onBlur={(e) => updateDeal.mutate({ id: deal.id, description: e.target.value || null, version: deal.version })}
          />
        </div>

        <Tabs defaultValue="timeline" className="mt-6">
          <TabsList className="w-full">
            <TabsTrigger value="timeline" className="flex-1">Timeline</TabsTrigger>
            <TabsTrigger value="conteudo" className="flex-1">Conteúdo</TabsTrigger>
            <TabsTrigger value="tasks" className="flex-1">Tarefas</TabsTrigger>
          </TabsList>

          <TabsContent value="timeline" className="space-y-3 pt-3">
            <div className="flex items-start gap-2 p-3 rounded-lg border border-border/40">
              <Select value={actType} onValueChange={(v) => setActType(v as DealActivity["type"])}>
                <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="note">Nota</SelectItem>
                  <SelectItem value="call">Chamada</SelectItem>
                  <SelectItem value="email">E-mail</SelectItem>
                  <SelectItem value="meeting">Reunião</SelectItem>
                </SelectContent>
              </Select>
              <Textarea
                value={actText} onChange={(e) => setActText(e.target.value)}
                placeholder="Descreva a atividade..." rows={2} className="flex-1"
              />
              <div className="flex flex-col gap-1">
                <Button
                  size="sm"
                  onClick={async () => {
                    if (!actText.trim()) return;
                    await addActivity.mutateAsync({ type: actType, title: actText.trim().slice(0, 80), content: actText.trim() });
                    setActText("");
                    setIntelResult(null);
                  }}
                >Add</Button>
                <Button
                  size="sm" variant="outline"
                  // A analise roda em edge function com organizacao gravada: na
                  // demonstracao o botao fica inerte em vez de falhar.
                  disabled={(!actText.trim() && !audioLigacao) || intelMutation.isPending || isDemoMode}
                  onClick={() => intelMutation.mutate()}
                  title={audioLigacao ? "Transcrever e analisar a ligação" : "Analisar com IA"}
                >
                  {intelMutation.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Brain className="h-3.5 w-3.5" />}
                </Button>
                <Button
                  size="sm" variant="ghost"
                  onClick={() => inputAudioRef.current?.click()}
                  title="Anexar áudio da ligação (wav, mp3, ogg, m4a)"
                >
                  <Mic className="h-3.5 w-3.5" />
                </Button>
                <input
                  ref={inputAudioRef}
                  type="file"
                  accept={ACCEPT_DE_AUDIO}
                  className="hidden"
                  onChange={(e) => {
                    void escolherAudio(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
              </div>
            </div>

            {audioLigacao && (
              <div className="flex items-center gap-2 text-xs rounded-md border border-border/40 bg-muted/30 px-2 py-1">
                <Mic className="h-3 w-3 text-primary" />
                <span className="truncate flex-1">{audioLigacao.nome}</span>
                <span className="text-muted-foreground">transcrever + talk ratio</span>
                <Button
                  size="icon" variant="ghost" className="h-5 w-5"
                  onClick={() => { setAudioLigacao(null); setTranscricaoAberta(false); }}
                  title="Remover áudio"
                  aria-label="Remover áudio da ligação"
                >
                  <X className="h-3 w-3" />
                </Button>
              </div>
            )}

            {intelResult && (
              <div className="p-3 rounded-lg border border-primary/30 glass space-y-2 text-xs">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-semibold">Análise IA</span>
                  <Badge variant={(SENTIMENT_COLORS[intelResult.sentiment as string] ?? "secondary") as Parameters<typeof Badge>[0]["variant"]}>
                    {intelResult.sentiment as string}
                  </Badge>
                  {!!intelResult.urgency && (
                    <Badge variant="outline">{intelResult.urgency as string}</Badge>
                  )}
                </div>
                {!!intelResult.summary && <p className="text-muted-foreground">{intelResult.summary as string}</p>}
                {Array.isArray(intelResult.buying_signals) && intelResult.buying_signals.length > 0 && (
                  <div><span className="font-medium text-success-text">Sinais:</span> {(intelResult.buying_signals as string[]).join("; ")}</div>
                )}
                {Array.isArray(intelResult.action_items) && intelResult.action_items.length > 0 && (
                  <div><span className="font-medium">Ações:</span> {(intelResult.action_items as string[]).join("; ")}</div>
                )}
                {Array.isArray(intelResult.next_steps) && intelResult.next_steps.length > 0 && (
                  <div><span className="font-medium">Próximos passos:</span> {(intelResult.next_steps as string[]).join("; ")}</div>
                )}
                {(() => {
                  const ratio = lerTalkRatio(intelResult.talk_ratio);
                  if (!ratio) return null;
                  return (
                    <div className="space-y-1">
                      <span className="font-medium">Talk ratio:</span> <span className="text-muted-foreground">{ratio.rotulo}</span>
                      <div className="flex h-1.5 rounded-full overflow-hidden bg-muted" role="img" aria-label={ratio.rotulo}>
                        <div className="bg-primary" style={{ width: `${ratio.vendedor}%` }} />
                        <div className="bg-primary/30 flex-1" />
                      </div>
                    </div>
                  );
                })()}
                {(() => {
                  const transcricao = lerTranscricao(intelResult.transcript);
                  if (transcricao.length === 0) return null;
                  return (
                    <div>
                      <button
                        type="button"
                        className="flex items-center gap-1 font-medium"
                        onClick={() => setTranscricaoAberta((v) => !v)}
                      >
                        <ChevronDown className={`h-3 w-3 transition-transform ${transcricaoAberta ? "" : "-rotate-90"}`} />
                        Transcrição ({transcricao.length} falas)
                      </button>
                      {transcricaoAberta && (
                        <div className="mt-1 max-h-56 overflow-y-auto space-y-1 text-muted-foreground">
                          {transcricao.map((seg, i) => (
                            <p key={i}>
                              <span className="font-medium text-foreground">
                                {seg.speaker === "vendedor" ? "Vendedor" : seg.speaker === "cliente" ? "Cliente" : "—"}:
                              </span>{" "}
                              {seg.text}
                            </p>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>
            )}

            <div className="space-y-2">
              {activities.map((a) => {
                // A análise de conversa entra com o tipo da interação que a
                // originou (o banco não aceita `conversation_intel`); quem a
                // identifica é `metadata.kind`.
                const meta = (a.metadata ?? {}) as Record<string, unknown>;
                const ehAnalise = a.type === "conversation_intel" || meta.kind === "conversation_intel";
                const Icon = ehAnalise ? Brain : (TYPE_ICONS[a.type] ?? FileText);
                return (
                  <div key={a.id} className="flex gap-3 p-3 rounded-lg border border-border/30 glass">
                    <div className="h-7 w-7 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                      <Icon className="h-3.5 w-3.5 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-foreground">{a.title}</p>
                      {a.content && a.content !== a.title && (
                        <p className="text-xs text-muted-foreground mt-0.5">{a.content}</p>
                      )}
                    {ehAnalise && !!meta.analysis && (
                      <div className="mt-1 flex flex-wrap gap-1">
                        {(() => {
                          const analysis = meta.analysis as Record<string, unknown>;
                          return <>
                            <Badge variant={(SENTIMENT_COLORS[analysis.sentiment as string] ?? "secondary") as Parameters<typeof Badge>[0]["variant"]} className="text-[10px]">{analysis.sentiment as string}</Badge>
                            {!!analysis.urgency && <Badge variant="outline" className="text-[10px]">{analysis.urgency as string}</Badge>}
                            {(() => {
                              const ratio = lerTalkRatio(analysis.talk_ratio);
                              return ratio ? <Badge variant="secondary" className="text-[10px]">{ratio.rotulo}</Badge> : null;
                            })()}
                          </>;
                        })()}
                      </div>
                    )}
                      <p className="text-[10px] text-muted-foreground mt-1">
                        {format(new Date(a.created_at), "dd MMM yyyy 'às' HH:mm", { locale: ptBR })}
                      </p>
                    </div>
                  </div>
                );
              })}
              {carregandoAtividades ? (
                <p role="status" className="text-xs text-muted-foreground text-center py-6">Carregando atividades…</p>
              ) : atividadesFalharam ? (
                <DataError
                  message="Não foi possível carregar o histórico deste negócio."
                  onRetry={() => void recarregarAtividades()}
                />
              ) : activities.length === 0 && (
                <p className="text-xs text-muted-foreground text-center py-6">Nenhuma atividade ainda</p>
              )}
            </div>
          </TabsContent>

          <TabsContent value="conteudo" className="space-y-2 pt-3">
            {recomendacoes.length === 0 ? (
              <p className="text-xs text-muted-foreground text-center py-6">
                Nenhum template sugerido para esta etapa
              </p>
            ) : (
              recomendacoes.map((rec) => (
                <div key={rec.template.id} className="p-3 rounded-lg border border-border/30 glass">
                  <div className="flex items-start gap-2">
                    <Sparkles className="h-3.5 w-3.5 text-primary mt-0.5 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-foreground truncate">{rec.template.name}</p>
                      {rec.template.subject && (
                        <p className="text-xs text-muted-foreground mt-0.5 truncate">
                          Assunto: {rec.template.subject}
                        </p>
                      )}
                      <ul className="mt-1 space-y-0.5">
                        {rec.reasons.map((r) => (
                          <li key={r} className="text-[10px] text-muted-foreground">
                            • {r}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <Badge variant="secondary" className="text-[10px] shrink-0">
                      {rec.template.category}
                    </Badge>
                  </div>
                </div>
              ))
            )}
            <p className="text-[10px] text-muted-foreground text-center pt-1">
              Sugestões calculadas a partir dos templates da sua organização
            </p>
          </TabsContent>

          <TabsContent value="tasks" className="pt-3">
            <DealTasksPanel dealId={deal.id} />
          </TabsContent>
        </Tabs>
      </SheetContent>
    </Sheet>
  );
}