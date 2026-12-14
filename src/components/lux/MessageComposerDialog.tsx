import { useState } from "react";
import { Loader2, MessageSquare, Send } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DataError } from "@/components/lux/DataError";
import {
  useMessageChannels,
  enviarMensagem,
  type MessageChannelKind,
} from "@/hooks/useMessageChannels";
import { toast } from "@/hooks/use-toast";

interface MessageComposerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Telefone do destinatario em E.164 ou com DDD. */
  defaultTo?: string | null;
  /** Nome exibido no cabecalho, so para contexto. */
  contatoNome?: string | null;
  /** Canal inicial; `whatsapp` por padrao. */
  defaultChannel?: MessageChannelKind;
  /** Chave de idempotencia estavel (ex.: `nba:<id>`): reenvio nao duplica. */
  dedupeKey?: string;
}

/**
 * G9 — compositor de WhatsApp/SMS reaproveitado por qualquer tela que ja tenha
 * o telefone do contato. Usa os canais cadastrados pela organizacao e envia
 * pela edge `message-send`; a credencial nunca passa pelo navegador.
 */
export function MessageComposerDialog({
  open,
  onOpenChange,
  defaultTo,
  contatoNome,
  defaultChannel = "whatsapp",
  dedupeKey,
}: MessageComposerDialogProps) {
  const { canais, carregando, erro, recarregar } = useMessageChannels();
  const [channelId, setChannelId] = useState<string>("");
  const [to, setTo] = useState<string>(defaultTo ?? "");
  const [body, setBody] = useState<string>("");
  const [enviando, setEnviando] = useState(false);

  const disponiveis = canais.filter((c) => c.is_active && c.channel === defaultChannel);
  const canalSelecionado = channelId || disponiveis[0]?.id || "";

  const enviar = async () => {
    if (!canalSelecionado) return;
    if (!body.trim()) return;
    setEnviando(true);
    try {
      const r = await enviarMensagem({
        channelId: canalSelecionado,
        body: body.trim(),
        to: to.trim() || undefined,
        dedupeKey: dedupeKey ? `${dedupeKey}:${channelId}:${body.length}` : undefined,
      });
      toast({
        title: r.deduplicado ? "Mensagem ja registrada" : "Mensagem enviada",
        description: r.provider_message_id ? `ID do provedor: ${r.provider_message_id}` : undefined,
      });
      setBody("");
      onOpenChange(false);
    } catch (e) {
      toast({ variant: "destructive", title: "Falha no envio", description: (e as Error).message });
    } finally {
      setEnviando(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <MessageSquare className="h-4 w-4" aria-hidden />
            Mensagem para {contatoNome || "o contato"}
          </DialogTitle>
          <DialogDescription>
            Envio imediato por um canal da organizacao. O texto fica registrado no historico de mensagens.
          </DialogDescription>
        </DialogHeader>

        {erro ? (
          <DataError message={erro} onRetry={recarregar} />
        ) : carregando ? (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Carregando canais…
          </div>
        ) : disponiveis.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Nenhum canal de {defaultChannel === "whatsapp" ? "WhatsApp" : "SMS"} ativo. Cadastre em
            Configuracoes &rarr; Seguranca &rarr; Canais de mensagem.
          </p>
        ) : (
          <div className="space-y-3">
            <div className="space-y-1">
              <Label htmlFor="msg-canal">Canal</Label>
              <select
                id="msg-canal"
                className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
                value={canalSelecionado}
                onChange={(e) => setChannelId(e.target.value)}
              >
                {disponiveis.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.channel})
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <Label htmlFor="msg-to">Destino (E.164)</Label>
              <Input
                id="msg-to"
                placeholder="+5511999999999"
                value={to}
                onChange={(e) => setTo(e.target.value)}
              />
              <p className="text-[11px] text-muted-foreground">Vazio = telefone do seu proprio perfil.</p>
            </div>
            <div className="space-y-1">
              <Label htmlFor="msg-body">Mensagem</Label>
              <textarea
                id="msg-body"
                rows={5}
                className="w-full rounded-md border border-input bg-background px-2 py-1.5 text-sm"
                placeholder="Ola {nome}, tudo bem?"
                value={body}
                onChange={(e) => setBody(e.target.value)}
              />
            </div>
          </div>
        )}

        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancelar
          </Button>
          <Button
            className="gap-1"
            onClick={enviar}
            disabled={enviando || !canalSelecionado || !body.trim()}
          >
            {enviando ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden /> : <Send className="h-3.5 w-3.5" aria-hidden />}
            Enviar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}