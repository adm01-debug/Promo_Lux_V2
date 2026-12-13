import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { db } from "@/integrations/supabase/withOrg";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { DataError } from "@/components/lux/DataError";
import { EmptyState } from "@/components/lux/EmptyState";
import { EmailVerifyBadge } from "@/components/lux/lusha/EmailVerifyBadge";
import { toast } from "@/hooks/use-toast";
import { UserPlus, Loader2, Users } from "lucide-react";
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
        .select("id, email, full_name, status, current_step, next_action_at, sequence_completed_at")
        .eq("campaign_id", campaignId!)
        .order("created_at", { ascending: true })
        .limit(500);
      if (error) throw error;
      return data ?? [];
    },
  });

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
                <li key={r.id} className="flex items-center justify-between gap-2 px-3 py-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm text-foreground">{r.full_name || r.email}</p>
                    <p className="truncate text-xs text-muted-foreground flex items-center gap-1">
                      <span className="truncate">{r.email}</span>
                      {r.email ? <EmailVerifyBadge email={r.email} /> : null}
                    </p>
                  </div>
                  <Badge variant="outline" className="shrink-0 text-[10px]">
                    {statusLabel[r.status] ?? r.status}
                    {!r.sequence_completed_at && r.status === "pending" ? ` · etapa ${(r.current_step ?? 0) + 1}` : ""}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
