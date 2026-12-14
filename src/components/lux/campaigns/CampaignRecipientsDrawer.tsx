import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { db } from "@/integrations/supabase/withOrg";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { DataError } from "@/components/lux/DataError";
import { EmptyState } from "@/components/lux/EmptyState";
import { EmailVerifyBadge } from "@/components/lux/lusha/EmailVerifyBadge";
import { toast } from "@/hooks/use-toast";
import { UserPlus, Loader2, Users, Sparkles, Wand2, Pencil, Mail, X } from "lucide-react";
import { situacaoDeInicio } from "@/lib/campaign-start";
import type { Tables } from "@/integrations/supabase/types";

interface CampaignRecipientsDrawerProps {
  campaign: Tables<"campaigns"> | null;
  onClose: () => void;
  canEdit: boolean;
}

interface EnqueueResponse {
  added?: number;
  total?: number | null;
  jaEstavam?: number;
  reason?: string;
  error?: string;
  ignorados?: { semEmail: number; suprimido: number; empresaExcluida: number; duplicado: number };
}

const statusLabel: Record<string, string> = {
  pending: "Aguardando",
  queued: "Na fila",
  sent: "Enviada",
  failed: "Falhou",
  bounced: "Devolvida",
  unsubscribed: "Descadastrado",
  replied: "Respondeu",
};

/** Texto individual gerado/ajustado para um destinatario (I4). */
type Destinatario = {
  id: string;
  email: string;
  full_name: string | null;
  status: string;
  current_step: number | null;
  next_action_at: string | null;
  sequence_completed_at: string | null;
  personalized_subject: string | null;
  personalized_body: string | null;
  personalized_at: string | null;
};

type RespostaIndividual = {
  gerados?: number;
  itens?: { recipient_id: string; email: string; subject: string; body: string }[];
  falhas?: { recipient_id: string; motivo: string }[];
  motivo?: string;
  error?: string;
};

/**
 * Quem vai receber a campanha. Antes desta tela a tabela de destinatarios so
 * era lida (drawer de rastreio): nao existia caminho para colocar ninguem la,
 * e o botao "Enviar agora" respondia sempre "Sem destinatarios pendentes".
 * A montagem usa os contatos da organizacao com e-mail, tirando descadastrados
 * e empresas excluidas; reenviar nao duplica.
 */
export function CampaignRecipientsDrawer({ campaign, onClose, canEdit }: CampaignRecipientsDrawerProps) {
  const queryClient = useQueryClient();
  const campaignId = campaign?.id ?? null;

  const { data: recipients = [], isLoading, error, refetch } = useQuery({
    queryKey: ["campaign-recipients", campaignId],
    enabled: !!campaignId,
    queryFn: async () => {
      const { data, error } = await db
        .from("campaign_recipients")
        .select("id, email, full_name, status, current_step, next_action_at, sequence_completed_at, personalized_subject, personalized_body, personalized_at")
        .eq("campaign_id", campaignId!)
        .order("created_at", { ascending: true })
        .limit(500);
      if (error) throw error;
      return (data ?? []) as Destinatario[];
    },
  });

  // Reescrita individual: o texto de UM destinatario passa a ser visto,
  // reescrito pela IA, ajustado a mao ou descartado neste drawer.
  const [editando, setEditando] = useState<string | null>(null);
  const [assunto, setAssunto] = useState("");
  const [corpo, setCorpo] = useState("");

  const reescrever = useMutation({
    mutationFn: async (recipientId: string) => {
      if (!campaignId) throw new Error("Campanha não selecionada");
      const { data, error } = await supabase.functions.invoke("email-writer-bulk", {
        body: { campaign_id: campaignId, recipient_ids: [recipientId] },
      });
      if (error) throw error;
      const res = (data ?? {}) as RespostaIndividual;
      if (res.error) throw new Error(res.error);
      if (res.falhas?.length) throw new Error(res.falhas[0].motivo);
      return res;
    },
    onSuccess: (res, recipientId) => {
      queryClient.invalidateQueries({ queryKey: ["campaign-recipients", campaignId] });
      const item = res.itens?.find((i) => i.recipient_id === recipientId);
      if (item) {
        setEditando(item.recipient_id);
        setAssunto(item.subject);
        setCorpo(item.body);
      }
      toast({ title: "E-mail reescrito", description: "Revise o texto e salve se estiver bom." });
    },
    onError: (err: Error) =>
      toast({ title: "Não foi possível reescrever", description: err.message, variant: "destructive" }),
  });

  const salvarTexto = useMutation({
    mutationFn: async (r: Destinatario) => {
      const { error } = await db
        .from("campaign_recipients")
        .update({
          personalized_subject: assunto.trim() || null,
          personalized_body: corpo.trim() || null,
          // O disparo so usa o texto no passo a que ele foi escrito.
          personalized_step: r.current_step ?? 0,
          personalized_at: new Date().toISOString(),
        })
        .eq("id", r.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["campaign-recipients", campaignId] });
      setEditando(null);
      toast({ title: "Texto salvo", description: "O disparo desta etapa vai usar este e-mail." });
    },
    onError: (err: Error) =>
      toast({ title: "Erro ao salvar o texto", description: err.message, variant: "destructive" }),
  });

  const descartarTexto = useMutation({
    mutationFn: async (recipientId: string) => {
      const { error } = await db
        .from("campaign_recipients")
        .update({
          personalized_subject: null,
          personalized_body: null,
          personalized_step: null,
          personalized_at: null,
          personalized_by: null,
        })
        .eq("id", recipientId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["campaign-recipients", campaignId] });
      setEditando(null);
      toast({ title: "Personalização removida", description: "Volta a valer o texto padrão da sequência." });
    },
    onError: (err: Error) =>
      toast({ title: "Erro ao remover", description: err.message, variant: "destructive" }),
  });

  function abrirEdicao(r: Destinatario) {
    setEditando(r.id);
    setAssunto(r.personalized_subject ?? "");
    setCorpo(r.personalized_body ?? "");
  }

  const ocupado =
    reescrever.isPending || salvarTexto.isPending || descartarTexto.isPending;

  const enqueue = useMutation({
    mutationFn: async () => {
      if (!campaignId) throw new Error("Campanha não selecionada");
      const { data, error } = await supabase.functions.invoke("campaign-enqueue-recipients", {
        body: { campaign_id: campaignId },
      });
      if (error) throw error;
      const res = (data ?? {}) as EnqueueResponse;
      if (res.error) throw new Error(res.error);
      return res;
    },
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["campaign-recipients", campaignId] });
      queryClient.invalidateQueries({ queryKey: ["campaigns"] });
      if (res.reason === "no_contacts") {
        toast({ title: "Nenhum contato na carteira", description: "Cadastre contatos com e-mail em Prospects para a campanha ter destinatários." });
        return;
      }
      if (res.reason === "nothing_eligible") {
        const i = res.ignorados;
        toast({ title: "Nenhum contato elegível", description: `Sem e-mail válido: ${i?.semEmail ?? 0} · descadastrados: ${i?.suprimido ?? 0} · empresa excluída: ${i?.empresaExcluida ?? 0} · repetidos: ${i?.duplicado ?? 0}` });
        return;
      }
      toast({
        title: `${res.added ?? 0} contato(s) adicionado(s)`,
        description: `${res.total ?? res.added ?? 0} no total · ${res.jaEstavam ?? 0} já estavam na lista`,
      });
    },
    onError: (err: Error) => toast({ title: "Erro ao montar a lista", description: err.message, variant: "destructive" }),
  });

  return (
    <Sheet open={!!campaign} onOpenChange={(open) => { if (!open) onClose(); }}>
      <SheetContent className="w-full sm:max-w-lg overflow-y-auto">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <Users className="h-4 w-4" /> Destinatários
          </SheetTitle>
          <SheetDescription>{campaign?.name}</SheetDescription>
        </SheetHeader>

        <div className="mt-3 text-xs text-muted-foreground">
          {situacaoDeInicio(campaign?.start_date) === "sem-data"
            ? "Sem data de início — dispara assim que ativada"
            : `${situacaoDeInicio(campaign?.start_date) === "agendada" ? "Agendada para" : "Iniciada em"} ${new Date(campaign!.start_date!).toLocaleDateString("pt-BR")}`}
        </div>

        <div className="mt-4 flex items-center justify-between gap-2">
          <p className="text-sm text-muted-foreground">{recipients.length} contato(s) na lista</p>
          <Button
            size="sm"
            className="gap-2"
            disabled={!canEdit || enqueue.isPending || !campaignId}
            onClick={() => enqueue.mutate()}
          >
            {enqueue.isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : <UserPlus className="h-3 w-3" />}
            Montar a partir dos contatos
          </Button>
        </div>

        <div className="mt-4">
          {error ? (
            <DataError message={error instanceof Error ? error.message : undefined} onRetry={() => refetch()} />
          ) : isLoading ? (
            <div className="space-y-2">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : recipients.length === 0 ? (
            <EmptyState icon={Users} title="Nenhum destinatário" description="Monte a lista a partir dos contatos com e-mail da sua organização." />
          ) : (
            <ul className="divide-y divide-border rounded-lg border border-border">
              {recipients.map((r) => (
                <li key={r.id} className="px-3 py-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm text-foreground">{r.full_name || r.email}</p>
                      <p className="truncate text-xs text-muted-foreground flex items-center gap-1">
                        <span className="truncate">{r.email}</span>
                        {r.email ? <EmailVerifyBadge email={r.email} /> : null}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <Badge variant="outline" className="text-[10px]">
                        {statusLabel[r.status] ?? r.status}
                        {!r.sequence_completed_at && r.status === "pending" ? ` · etapa ${(r.current_step ?? 0) + 1}` : ""}
                      </Badge>
                      {r.personalized_at ? (
                        <Button
                          size="icon"
                          variant="ghost"
                          className="h-7 w-7"
                          title="Ver e ajustar o e-mail deste contato"
                          aria-label={`Ver e-mail de ${r.email}`}
                          disabled={editando === r.id}
                          onClick={() => abrirEdicao(r)}
                        >
                          <Mail className="h-3.5 w-3.5" />
                        </Button>
                      ) : null}
                      <Button
                        size="icon"
                        variant="ghost"
                        className="h-7 w-7"
                        title="Escrever um e-mail só para este contato com IA"
                        aria-label={`Escrever e-mail com IA para ${r.email}`}
                        disabled={!canEdit || ocupado}
                        onClick={() => reescrever.mutate(r.id)}
                      >
                        {reescrever.isPending && reescrever.variables === r.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Sparkles className="h-3.5 w-3.5" />
                        )}
                      </Button>
                    </div>
                  </div>

                  {editando === r.id ? (
                    <div className="mt-2 space-y-2 rounded-md border border-border bg-muted/30 p-2">
                      <p className="text-[11px] text-muted-foreground">
                        E-mail individual — vale para a etapa atual deste contato.
                      </p>
                      <Input
                        value={assunto}
                        onChange={(e) => setAssunto(e.target.value)}
                        placeholder="Assunto"
                        aria-label="Assunto do e-mail"
                        className="h-8 text-sm"
                      />
                      <Textarea
                        value={corpo}
                        onChange={(e) => setCorpo(e.target.value)}
                        placeholder="Corpo do e-mail"
                        aria-label="Corpo do e-mail"
                       rows={6}
                        className="text-sm"
                      />
                      <div className="flex flex-wrap items-center gap-2">
                        <Button
                          size="sm"
                          className="gap-1"
                          disabled={!canEdit || ocupado}
                          onClick={() => salvarTexto.mutate(r)}
                        >
                          {salvarTexto.isPending ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : (
                            <Pencil className="h-3 w-3" />
                          )}
                          Salvar
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="gap-1"
                          disabled={!canEdit || ocupado}
                          onClick={() => reescrever.mutate(r.id)}
                        >
                          <Wand2 className="h-3 w-3" /> Reescrever com IA
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="gap-1"
                          disabled={!canEdit || ocupado}
                          onClick={() => descartarTexto.mutate(r.id)}
                        >
                          <X className="h-3 w-3" /> Descartar
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => setEditando(null)}
                        >
                          Fechar
                        </Button>
                      </div>
                    </div>
                  ) : r.personalized_at ? (
                    <p className="mt-1 truncate text-[11px] text-muted-foreground">
                      <span className="font-medium text-foreground/80">E-mail individual:</span>{" "}
                      {r.personalized_subject || "(sem assunto)"}
                    </p>
                  ) : null}
                </li>
              ))}
            </ul>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
