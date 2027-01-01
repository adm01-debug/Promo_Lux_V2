import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { db } from "@/integrations/supabase/withOrg";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { DataError } from "@/components/lux/DataError";
import { Mail, MousePointerClick, Eye, AlertCircle, Reply, UserMinus, Clock, XCircle, RefreshCw } from "lucide-react";
import { traduzirErroTecnico } from "@/lib/mensagensDeErro";
import { toast } from "@/hooks/use-toast";

interface Recipient {
  id: string;
  email: string;
  full_name: string | null;
  status: string;
  sent_at: string | null;
  open_count: number;
  click_count: number;
  first_opened_at: string | null;
  last_opened_at: string | null;
  first_clicked_at: string | null;
  replied_at: string | null;
  bounced_at: string | null;
  unsubscribed_at: string | null;
}

interface ReviewRow {
  id: string;
  recipient_id: string;
  step_index: number;
  sending_started_at: string | null;
  send_error: string | null;
  campaign_recipients: { email: string; full_name: string | null } | null;
}

interface Event {
  id: string;
  event_type: string;
  url: string | null;
  occurred_at: string;
  recipient_id: string;
}

const eventIcon: Record<string, React.ReactNode> = {
  open: <Eye className="h-3 w-3 text-primary" />,
  click: <MousePointerClick className="h-3 w-3 text-success" />,
  bounce: <AlertCircle className="h-3 w-3 text-destructive" />,
  reply: <Reply className="h-3 w-3 text-success" />,
  unsubscribe: <UserMinus className="h-3 w-3 text-warning" />,
  sent: <Mail className="h-3 w-3 text-muted-foreground" />,
  queued: <Clock className="h-3 w-3 text-muted-foreground" />,
  failed: <XCircle className="h-3 w-3 text-destructive" />,
};

const statusBadgeVariant = (status: string): "outline" | "default" | "secondary" | "destructive" => {
  switch (status) {
    case "failed":
    case "bounced":
      return "destructive";
    case "sent":
    case "replied":
      return "default";
    case "queued":
    case "pending":
      return "secondary";
    default:
      return "outline";
  }
};

export const CampaignTrackingDrawer = ({
  campaignId,
  campaignName,
  open,
  onOpenChange,
}: {
  campaignId: string | null;
  campaignName: string;
  open: boolean;
  onOpenChange: (v: boolean) => void;
}) => {
  const {
    data: recipients = [],
    isLoading: loadingR,
    error: errR,
    refetch: refetchR,
  } = useQuery({
    queryKey: ["campaign-recipients", campaignId],
    enabled: !!campaignId && open,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("campaign_recipients")
        .select("*")
        .eq("campaign_id", campaignId!)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as Recipient[];
    },
  });

  const {
    data: events = [],
    isLoading: loadingE,
    error: errE,
    refetch: refetchE,
  } = useQuery({
    queryKey: ["campaign-events", campaignId],
    enabled: !!campaignId && open,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("campaign_events")
        .select("id,event_type,url,occurred_at,recipient_id")
        .eq("campaign_id", campaignId!)
        .order("occurred_at", { ascending: false })
        .limit(100);
      if (error) throw error;
      return data as Event[];
    },
  });

  const { data: replies = [], error: errReplies, refetch: refetchReplies } = useQuery({
    queryKey: ["campaign-replies", campaignId],
    enabled: !!campaignId && open,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("campaign_replies")
        .select("id,recipient_id,from_email,from_name,subject,snippet,received_at")
        .eq("campaign_id", campaignId!)
        .order("received_at", { ascending: false })
        .limit(50);
      if (error) throw error;
      return data as Array<{ id: string; recipient_id: string; from_email: string | null; from_name: string | null; subject: string | null; snippet: string | null; received_at: string }>;
    },
  });

  // Estatísticas de teste A/B por variante (via RPC segura campaign_ab_stats).
  const { data: abStats = [], error: errAbStats } = useQuery({
    queryKey: ["campaign-ab-stats", campaignId],
    enabled: !!campaignId && open,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("campaign_ab_stats", { _campaign_id: campaignId! });
      if (error) throw error;
      return data as Array<{
        variant: string; recipients: number; sent: number; opened: number;
        clicked: number; replied: number; bounced: number;
        open_rate: number | null; click_rate: number | null; reply_rate: number | null;
        p_value: number | null; lift_pct: number | null;
        is_significant: boolean; is_winner: boolean;
      }>;
    },
  });

  // A-097: conversão por passo da sequência. A tela só tinha o total da
  // campanha, então não dava para ver em qual e-mail a sequência perde o
  // contato. Vem da RPC campaign_step_stats, que atribui cada abertura/clique
  // à última mensagem enviada àquele destinatário até o evento.
  const { data: passos = [], error: errPassos, refetch: refetchPassos } = useQuery({
    queryKey: ["campaign-step-stats", campaignId],
    enabled: !!campaignId && open,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("campaign_step_stats", { _campaign_id: campaignId! });
      if (error) throw error;
      return data ?? [];
    },
  });

  // Configuração/estado oficial do teste A/B (vencedora auto-decidida).
  const { data: abConfig, error: errAbConfig } = useQuery({
    queryKey: ["campaign-ab-config", campaignId],
    enabled: !!campaignId && open,
    queryFn: async () => {
      const { data, error } = await db
        .from("campaigns")
        .select(
          "ab_test_enabled,ab_winner_metric,ab_winner_variant,ab_winner_decided_at,ab_winner_p_value,ab_winner_lift,ab_winner_reason,ab_min_sample,ab_min_confidence",
        )
        .eq("id", campaignId!)
        .maybeSingle();
      if (error) throw error;
      return data as {
        ab_test_enabled: boolean;
        ab_winner_metric: string;
        ab_winner_variant: string | null;
        ab_winner_decided_at: string | null;
        ab_winner_p_value: number | null;
        ab_winner_lift: number | null;
        ab_winner_reason: string | null;
        ab_min_sample: number;
        ab_min_confidence: number;
      } | null;
    },
  });

  // Mensagens presas em "enviando" que o reaper mandou para revisão humana
  // (etapa 062). Nunca são reenviadas automaticamente: reenviar e-mail por
  // engano é pior do que deixar preso, então quem decide é o dono.
  const {
    data: reviewRows,
    error: errReview,
    refetch: refetchReview,
  } = useQuery({
    queryKey: ["campaign-messages-review", campaignId],
    enabled: !!campaignId && open,
    queryFn: async () => {
      const { data, error } = await db
        .from("campaign_messages")
        .select("id, recipient_id, step_index, sending_started_at, send_error, campaign_recipients(email, full_name)")
        .eq("campaign_id", campaignId!)
        .eq("delivery_status", "needs_review")
        .order("sending_started_at", { ascending: false })
        .limit(50);
      if (error) throw error;
      return (data ?? []) as unknown as ReviewRow[];
    },
  });

  // E065: decisão do dono sobre um envio preso em revisão. "Reenviar" libera a
  // reserva e deixa o motor enviar no próximo ciclo; "dar como enviado" só
  // avança a etapa. Nenhum dos dois envia e-mail da tela.
  const queryClient = useQueryClient();
  const resolver = useMutation({
    mutationFn: async (entrada: { message_id: string; acao: "reenviar" | "marcar_enviado" }) => {
      const { data, error } = await supabase.functions.invoke("campaign-dispatch", {
        body: { action: "resolver-revisao", ...entrada },
      });
      if (error) throw error;
      const resposta = (data ?? {}) as { ok?: boolean; error?: string };
      if (resposta.error || resposta.ok !== true) {
        throw new Error(resposta.error ?? "falha ao resolver a revisão");
      }
      return resposta;
    },
    onSuccess: (_resposta, entrada) => {
      void refetchReview();
      void queryClient.invalidateQueries({ queryKey: ["campaign-recipients", campaignId] });
      toast({
        title: entrada.acao === "reenviar" ? "Liberado para reenvio" : "Marcado como enviado",
        description: entrada.acao === "reenviar"
          ? "O motor envia no próximo ciclo da campanha."
          : "A etapa foi confirmada e a sequência segue para a próxima.",
      });
    },
    onError: (err: Error) => toast({
      title: "Não foi possível resolver a revisão",
      description: traduzirErroTecnico(err.message),
      variant: "destructive",
    }),
  });

  // Falha de carregamento não pode virar "zero" silencioso: os KPIs abaixo
  // derivam de recipients e ficariam mentindo com 0.
  const loadErrors = [errR, errE, errReplies, errAbStats, errAbConfig, errReview, errPassos].filter(Boolean) as Error[];
  const loadFailed = loadErrors.length > 0;
  const retryAll = () => {
    void refetchR();
    void refetchE();
    void refetchReplies();
    void refetchReview();
    void refetchPassos();
  };

  const hasAbTest = abStats.length > 1;
  // Vencedora OFICIAL: só a decisão persistida pelo banco, que exige
  // significância estatística (p <= 1 - ab_min_confidence). Nunca é inferida
  // no cliente: taxa maior com amostra pequena é ruído, não vitória.
  const winner = abConfig?.ab_winner_variant ?? null;
  // Líder provisório pela métrica, só para orientar a leitura da tabela.
  const leader = hasAbTest
    ? [...abStats].sort(
        (a, b) => (b.reply_rate ?? 0) - (a.reply_rate ?? 0) || (b.open_rate ?? 0) - (a.open_rate ?? 0),
      )[0]?.variant ?? null
    : null;
  const minConfidence = abConfig?.ab_min_confidence ?? 0.95;


  const sent = recipients.filter((r) => r.sent_at).length;
  const opened = recipients.filter((r) => r.open_count > 0).length;
  const clicked = recipients.filter((r) => r.click_count > 0).length;
  const replied = recipients.filter((r) => r.replied_at).length;
  const failed = recipients.filter((r) => r.status === "failed").length;
  const bounced = recipients.filter((r) => r.bounced_at || r.status === "bounced").length;
  const queued = recipients.filter((r) => r.status === "queued" || r.status === "pending").length;
  const openRate = sent ? Math.round((opened / sent) * 100) : 0;
  const clickRate = sent ? Math.round((clicked / sent) * 100) : 0;
  const replyRate = sent ? Math.round((replied / sent) * 100) : 0;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="bg-card border-border/50 w-full sm:max-w-2xl overflow-y-auto">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <BarIcon /> Tracking — {campaignName}
          </SheetTitle>
          <SheetDescription>Aberturas, cliques e eventos por destinatário</SheetDescription>
        </SheetHeader>

        {loadFailed && (
          <div className="mt-4 rounded-lg border border-destructive/40 bg-destructive/10 p-3 flex flex-col gap-2">
            <p className="text-[11px] text-destructive flex items-center gap-1.5">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              Não foi possível carregar todos os dados desta campanha — os números abaixo podem estar
              incompletos.
            </p>
            <p className="text-[10px] text-muted-foreground break-words">
              {loadErrors.map((e) => e.message).join(" · ")}
            </p>
            <Button variant="outline" size="sm" className="self-start h-7 gap-1.5" onClick={retryAll}>
              <RefreshCw className="h-3 w-3" /> Tentar novamente
            </Button>
          </div>
        )}

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-6">
          {[
            { label: "Enviados", value: sent },
            { label: "Open rate", value: `${openRate}%` },
            { label: "Click rate", value: `${clickRate}%` },
            { label: "Reply rate", value: `${replyRate}%` },
            { label: "Na fila", value: queued },
            { label: "Falhas", value: failed },
            { label: "Bounces", value: bounced },
            { label: "Total", value: recipients.length },
          ].map((s) => (
            <div key={s.label} className="glass rounded-lg p-3">
              <span className="text-[10px] uppercase tracking-widest text-muted-foreground">{s.label}</span>
              <p className="text-lg font-bold font-mono mt-1 text-foreground">{s.value}</p>
            </div>
          ))}
        </div>

        {(reviewRows?.length ?? 0) > 0 && (
          <section className="mt-6 rounded-lg border border-warning/40 bg-warning/10 p-3">
            <h3 className="text-xs uppercase tracking-widest text-warning flex items-center gap-1.5 mb-1">
              <AlertCircle className="h-3.5 w-3.5" />
              {reviewRows!.length} envio(s) preso(s) aguardando sua revisão
            </h3>
            <p className="text-[11px] text-muted-foreground mb-2">
              O motor reservou a mensagem mas não recebeu resposta do provedor. Não reenviamos
              automaticamente porque o e-mail pode já ter saído. Confira na conta remetente antes de
              decidir.
            </p>
            <ul className="space-y-1.5">
              {reviewRows!.map((m) => (
                <li key={m.id} className="glass rounded-md px-2.5 py-2 text-[11px]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium truncate">
                      {m.campaign_recipients?.full_name || m.campaign_recipients?.email || m.recipient_id.slice(0, 8)}
                    </span>
                    <span className="font-mono text-[10px] text-muted-foreground shrink-0">
                      etapa {m.step_index + 1}
                      {m.sending_started_at && (
                        <> · {new Date(m.sending_started_at).toLocaleString("pt-BR", {
                          day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit",
                        })}</>
                      )}
                    </span>
                  </div>
                  {m.send_error && (
                    <p className="text-[10px] text-muted-foreground break-words mt-0.5">{m.send_error}</p>
                  )}
                  <div className="flex items-center gap-1.5 mt-1.5">
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-6 px-2 text-[10px] gap-1"
                      disabled={resolver.isPending}
                      onClick={() => resolver.mutate({ message_id: m.id, acao: "reenviar" })}
                    >
                      <RefreshCw className="h-3 w-3" /> Reenviar
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-6 px-2 text-[10px] gap-1"
                      disabled={resolver.isPending}
                      onClick={() => resolver.mutate({ message_id: m.id, acao: "marcar_enviado" })}
                    >
                      <Mail className="h-3 w-3" /> Dar como enviado
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        )}

        <section className="mt-6">
          <h3 className="text-xs uppercase tracking-widest text-muted-foreground mb-2">
            Conversão por passo da sequência
          </h3>
          {errPassos ? (
            <DataError
              message={`Não foi possível carregar a conversão por passo: ${traduzirErroTecnico((errPassos as Error).message)}`}
              onRetry={() => refetchPassos()}
            />
          ) : passos.length === 0 ? (
            <p className="text-xs text-muted-foreground py-6 text-center">
              Nenhum e-mail da sequência saiu ainda.
            </p>
          ) : (
            <div className="space-y-2">
              {passos.map((p) => (
                <div key={p.step_index} className="glass rounded-lg p-3">
                  <div className="flex items-center justify-between mb-2">
                    <Badge variant="outline" className="h-5">Passo {p.step_index + 1}</Badge>
                    <span className="text-[10px] text-muted-foreground font-mono">
                      {p.enviados} enviado(s)
                      {p.continuou > 0 && <> · {p.continuou} seguiu para o passo {p.step_index + 2}</>}
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-2 text-center">
                    <div>
                      <p className="text-sm font-bold font-mono text-foreground">{p.open_rate ?? 0}%</p>
                      <span className="text-[10px] text-muted-foreground">Abriu ({p.abertos})</span>
                    </div>
                    <div>
                      <p className="text-sm font-bold font-mono text-foreground">{p.click_rate ?? 0}%</p>
                      <span className="text-[10px] text-muted-foreground">Clicou ({p.clicados})</span>
                    </div>
                    <div>
                      <p className="text-sm font-bold font-mono text-foreground">{p.reply_rate ?? 0}%</p>
                      <span className="text-[10px] text-muted-foreground">Respondeu ({p.respondidos})</span>
                    </div>
                    <div>
                      <p className="text-sm font-bold font-mono text-foreground">{p.continue_rate ?? 0}%</p>
                      <span className="text-[10px] text-muted-foreground">Continuou</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {hasAbTest && (
          <section className="mt-6">
            <h3 className="text-xs uppercase tracking-widest text-muted-foreground mb-2">Teste A/B por variante</h3>
            {abConfig?.ab_winner_variant && abConfig.ab_winner_decided_at ? (
              <>
                <p className="text-[11px] text-primary mb-2">
                  Vencedora <strong>{abConfig.ab_winner_variant}</strong> definida em{" "}
                  {new Date(abConfig.ab_winner_decided_at).toLocaleString("pt-BR", {
                    day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit",
                  })}{" "}
                  (métrica: {abConfig.ab_winner_metric}
                  {abConfig.ab_winner_p_value != null && (
                    <>
                      , p-valor {abConfig.ab_winner_p_value.toFixed(4)}
                      {abConfig.ab_winner_lift != null && <> , ganho {abConfig.ab_winner_lift.toFixed(1)}%</>}
                    </>
                  )}
                  ).
                </p>
                {abConfig.ab_winner_reason && (
                  <p className="text-[10px] text-muted-foreground mb-2">{abConfig.ab_winner_reason}</p>
                )}
              </>
            ) : hasAbTest ? (
              <p className="text-[11px] text-muted-foreground mb-2">
                Sem significância estatística ainda — o teste segue dividindo o tráfego. Só há vencedora quando o
                p-valor fica abaixo de {(1 - minConfidence).toFixed(2)} e cada variante tem no mínimo{" "}
                {abConfig?.ab_min_sample ?? 20} envios.
                {leader && <> Líder provisório: <strong>{leader}</strong>.</>}
              </p>
            ) : null}
            <div className="space-y-2">
              {abStats.map((v) => (
                <div
                  key={v.variant}
                  className={`glass rounded-lg p-3 ${
                    v.variant === winner
                      ? "ring-1 ring-primary/60"
                      : v.variant === leader
                        ? "ring-1 ring-border"
                        : ""
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <Badge variant={v.variant === winner ? "default" : "outline"} className="h-5">
                        Variante {v.variant}
                      </Badge>
                      {v.variant === winner ? (
                        <span className="text-[10px] uppercase tracking-widest text-primary">Vencedora</span>
                      ) : v.variant === leader ? (
                        <span className="text-[10px] uppercase tracking-widest text-muted-foreground">
                          Líder provisório
                        </span>
                      ) : null}
                    </div>
                    <span className="text-[10px] text-muted-foreground font-mono">
                      {v.sent}/{v.recipients} enviados
                      {v.p_value != null && <> · p {v.p_value.toFixed(4)}</>}
                      {v.lift_pct != null && v.variant !== leader && (
                        <> · {v.lift_pct > 0 ? "+" : ""}{v.lift_pct.toFixed(1)}%</>
                      )}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div>
                      <p className="text-sm font-bold font-mono text-foreground">{v.open_rate ?? 0}%</p>
                      <span className="text-[10px] text-muted-foreground">Open</span>
                    </div>
                    <div>
                      <p className="text-sm font-bold font-mono text-foreground">{v.click_rate ?? 0}%</p>
                      <span className="text-[10px] text-muted-foreground">Click</span>
                    </div>
                    <div>
                      <p className="text-sm font-bold font-mono text-foreground">{v.reply_rate ?? 0}%</p>
                      <span className="text-[10px] text-muted-foreground">Reply</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}



        <section className="mt-6">
          <h3 className="text-xs uppercase tracking-widest text-muted-foreground mb-2">Destinatários ({recipients.length})</h3>
          {errR ? (
            <DataError
              message={`Não foi possível carregar os destinatários: ${traduzirErroTecnico((errR as Error).message)}`}
              onRetry={() => refetchR()}
            />
          ) : loadingR ? (
            <div className="space-y-2">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
          ) : recipients.length === 0 ? (
            <p className="text-xs text-muted-foreground py-6 text-center">Sem destinatários ainda.</p>
          ) : (
            <div className="space-y-1.5 max-h-[40vh] overflow-y-auto">
              {recipients.map((r) => (
                <div key={r.id} className="glass rounded-md p-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-medium truncate">{r.full_name || r.email}</p>
                    <p className="text-[10px] text-muted-foreground truncate">{r.email}</p>
                  </div>
                  <div className="flex items-center gap-1.5 text-[10px] shrink-0">
                    <Badge variant="outline" className="gap-1 h-5"><Eye className="h-2.5 w-2.5" />{r.open_count}</Badge>
                    <Badge variant="outline" className="gap-1 h-5"><MousePointerClick className="h-2.5 w-2.5" />{r.click_count}</Badge>
                    <Badge variant={statusBadgeVariant(r.status)} className="h-5 capitalize">{r.status}</Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="mt-6">
          <h3 className="text-xs uppercase tracking-widest text-muted-foreground mb-2">Timeline de eventos</h3>
          {errE ? (
            <DataError
              message={`Não foi possível carregar a timeline de eventos: ${traduzirErroTecnico((errE as Error).message)}`}
              onRetry={() => refetchE()}
            />
          ) : loadingE ? (
            <div className="space-y-2">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-8 w-full" />)}</div>
          ) : events.length === 0 ? (
            <p className="text-xs text-muted-foreground py-6 text-center">Sem eventos ainda.</p>
          ) : (
            <div className="space-y-1 max-h-[30vh] overflow-y-auto">
              {events.map((ev) => {
                const r = recipients.find((x) => x.id === ev.recipient_id);
                return (
                  <div key={ev.id} className="flex items-center gap-2 py-1.5 px-2 rounded hover:bg-muted/30 text-[11px]">
                    {eventIcon[ev.event_type] ?? <Mail className="h-3 w-3" />}
                    <span className="capitalize font-medium w-16">{ev.event_type}</span>
                    <span className="text-muted-foreground truncate flex-1">{r?.email ?? ev.recipient_id.slice(0, 8)}</span>
                    {ev.url && <span className="text-muted-foreground truncate max-w-[40%]">{ev.url}</span>}
                    <span className="text-muted-foreground font-mono shrink-0">
                      {new Date(ev.occurred_at).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="mt-6">
          <h3 className="text-xs uppercase tracking-widest text-muted-foreground mb-2">Respostas ({replies.length})</h3>
          {errReplies ? (
            <DataError
              message={`Não foi possível carregar as respostas: ${traduzirErroTecnico((errReplies as Error).message)}`}
              onRetry={() => refetchReplies()}
            />
          ) : replies.length === 0 ? (
            <p className="text-xs text-muted-foreground py-6 text-center">Sem respostas detectadas. Conecte uma caixa em Integrações → Email Accounts.</p>
          ) : (
            <div className="space-y-2 max-h-[40vh] overflow-y-auto">
              {replies.map((rp) => (
                <div key={rp.id} className="glass rounded-md p-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-medium truncate">{rp.from_name || rp.from_email}</p>
                    <span className="text-[10px] text-muted-foreground font-mono shrink-0">
                      {new Date(rp.received_at).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}
                    </span>
                  </div>
                  {rp.subject && <p className="text-[11px] text-muted-foreground truncate mt-0.5">{rp.subject}</p>}
                  {rp.snippet && <p className="text-[11px] mt-1 line-clamp-2">{rp.snippet}</p>}
                </div>
              ))}
            </div>
          )}
        </section>
      </SheetContent>
    </Sheet>
  );
};

const BarIcon = () => (
  <svg className="h-5 w-5 text-primary" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <path d="M3 3v18h18" /><path d="M7 14l4-4 4 4 5-5" />
  </svg>
);