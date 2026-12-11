import { useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Sparkles, Loader2, Wand2, AlertTriangle, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { useEmailTemplates, markEmailTemplateUsed } from "@/hooks/useEmailTemplates";
import { toast } from "@/hooks/use-toast";

type Props = {
  campaignId: string;
  campaignName: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

type Item = { recipient_id: string; email: string; subject: string; body: string };
type Falha = { recipient_id: string; email?: string; motivo: string };
type Resposta = { gerados: number; falhas: Falha[]; itens: Item[]; motivo?: string };

const TONS = [
  { value: "consultivo", label: "Consultivo (padrao)" },
  { value: "direto", label: "Direto" },
  { value: "amigavel", label: "Amigavel" },
  { value: "formal", label: "Formal" },
] as const;

/**
 * I4: escrita de e-mail em lote para os destinatarios de uma campanha.
 * Cada destinatario recebe assunto e corpo escritos para ele; o disparo normal
 * passa a preferir esse texto no passo correspondente.
 */
export function BulkEmailWriter({ campaignId, campaignName, open, onOpenChange }: Props) {
  const queryClient = useQueryClient();
  const { data: templates } = useEmailTemplates();
  const [templateId, setTemplateId] = useState<string>("");
  const [tone, setTone] = useState<string>("consultivo");
  const [instrucoes, setInstrucoes] = useState("");
  const [quantidade, setQuantidade] = useState("10");

  const mutation = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.functions.invoke("email-writer-bulk", {
        body: {
          campaign_id: campaignId,
          template_id: templateId || undefined,
          tone,
          instructions: instrucoes.trim() || undefined,
          limit: Number(quantidade) || 10,
        },
      });
      if (error) throw error;
      return data as Resposta;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["campaign-recipients"] });
      if (data.motivo && data.gerados === 0) {
        toast({ title: "Nada a escrever", description: "Sem destinatarios pendentes nesta campanha." });
        return;
      }
      if (templateId) void markEmailTemplateUsed(templateId);
      toast({
        title: `${data.gerados} e-mail(s) escrito(s)`,
        description: data.falhas.length > 0 ? `${data.falhas.length} falha(s) — veja a lista.` : "Prontos para o proximo disparo.",
      });
    },
    onError: (err: Error) => toast({ title: "Falha ao escrever os e-mails", description: err.message, variant: "destructive" }),
  });

  const resultado = mutation.data;
  const falhas = useMemo(() => resultado?.falhas ?? [], [resultado]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-card border-border/50 max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Wand2 className="h-5 w-5 text-primary" /> Escrever e-mails em lote
          </DialogTitle>
          <DialogDescription>
            Cada destinatario de {campaignName} recebe assunto e corpo escritos para ele. O que nao for escrito continua usando o texto da sequencia.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">Template de partida</Label>
              <Select value={templateId} onValueChange={setTemplateId}>
                <SelectTrigger className="h-9 text-xs">
                  <SelectValue placeholder="Sequencia da campanha" />
                </SelectTrigger>
                <SelectContent>
                  {(templates ?? []).map((t) => (
                    <SelectItem key={t.id} value={t.id} className="text-xs">{t.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">Tom</Label>
              <Select value={tone} onValueChange={setTone}>
                <SelectTrigger className="h-9 text-xs"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {TONS.map((t) => <SelectItem key={t.value} value={t.value} className="text-xs">{t.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">Quantos destinatarios (maximo 25)</Label>
            <Select value={quantidade} onValueChange={setQuantidade}>
              <SelectTrigger className="h-9 text-xs"><SelectValue /></SelectTrigger>
              <SelectContent>
                {["5", "10", "15", "25"].map((n) => <SelectItem key={n} value={n} className="text-xs">{n}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">Instrucoes (opcional)</Label>
            <Textarea
              value={instrucoes}
              onChange={(e) => setInstrucoes(e.target.value)}
              placeholder="Ex.: citar o feirao de brindes de marco; falar do brinde personalizado do segmento."
              className="min-h-[70px] text-xs"
              maxLength={500}
            />
          </div>

          <Button onClick={() => mutation.mutate()} disabled={mutation.isPending} className="w-full gap-2">
            {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            {mutation.isPending ? "Escrevendo..." : "Escrever para os destinatarios"}
          </Button>

          {resultado && (
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <CheckCircle2 className="h-3.5 w-3.5 text-success" />
                {resultado.gerados} gravado(s)
                {falhas.length > 0 && <Badge variant="destructive" className="text-[10px]">{falhas.length} falha(s)</Badge>}
              </div>
              {resultado.itens.length > 0 && (
                <div className="max-h-56 overflow-y-auto space-y-2 pr-1">
                  {resultado.itens.map((item) => (
                    <div key={item.recipient_id} className="rounded-md border border-border/50 p-2">
                      <div className="text-[11px] font-medium text-foreground">{item.email}</div>
                      <div className="text-xs text-primary">{item.subject}</div>
                      <p className="text-[11px] text-muted-foreground whitespace-pre-line line-clamp-4">{item.body}</p>
                    </div>
                  ))}
                </div>
              )}
              {falhas.length > 0 && (
                <div className="rounded-md border border-destructive/40 p-2 space-y-1">
                  {falhas.map((f, k) => (
                    <div key={`${f.recipient_id}-${k}`} className="flex items-start gap-1.5 text-[11px] text-muted-foreground">
                      <AlertTriangle className="h-3 w-3 text-destructive mt-0.5 shrink-0" />
                      <span>{f.email ?? f.recipient_id}: {f.motivo}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}