import { useState } from "react";
import { MessageSquare, Send, Loader2, Plus, Trash2, ShieldCheck, Power } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { DataError } from "@/components/lux/DataError";
import {
  useMessageChannels,
  enviarMensagem,
  type MessageChannel,
  type MessageChannelKind,
} from "@/hooks/useMessageChannels";
import { toast } from "@/hooks/use-toast";

interface FormState {
  id: string | null;
  channel: MessageChannelKind;
  name: string;
  account_ref: string;
  from_number: string;
  secret: string;
}

const FORM_VAZIO: FormState = {
  id: null,
  channel: "whatsapp",
  name: "",
  account_ref: "",
  from_number: "",
  secret: "",
};

const ROTULO_CANAL: Record<MessageChannelKind, string> = {
  whatsapp: "WhatsApp (Cloud API)",
  sms: "SMS (Twilio)",
};

/**
 * G9 — credenciais de WhatsApp/SMS por organização.
 *
 * O token do provedor é enviado uma única vez, cifrado no banco por
 * `message_channel_save`; depois a tela mostra apenas os 4 últimos dígitos.
 */
export function MessageChannelsPanel() {
  const { canais, carregando, erro, recarregar, salvar, alternarAtivo, remover } = useMessageChannels();
  const [form, setForm] = useState<FormState>(FORM_VAZIO);
  const [teste, setTeste] = useState<{ channelId: string; to: string; body: string } | null>(null);
  const [enviando, setEnviando] = useState(false);

  const iniciarNovo = () => setForm(FORM_VAZIO);

  const iniciarEdicao = (canal: MessageChannel) =>
    setForm({
      id: canal.id,
      channel: canal.channel,
      name: canal.name,
      account_ref: canal.account_ref,
      from_number: canal.from_number ?? "",
      secret: "",
    });

  const submeter = async () => {
    if (!form.name.trim() || !form.account_ref.trim()) {
      toast({ variant: "destructive", title: "Preencha o nome e o identificador da conta" });
      return;
    }
    if (!form.id && !form.secret.trim()) {
      toast({ variant: "destructive", title: "Informe o token do provedor" });
      return;
    }
    await salvar.mutateAsync({
      id: form.id,
      channel: form.channel,
      name: form.name.trim(),
      account_ref: form.account_ref.trim(),
      from_number: form.from_number.trim() || null,
      secret: form.secret.trim() || null,
    });
    setForm(FORM_VAZIO);
  };

  const testar = async () => {
    if (!teste || !teste.body.trim()) return;
    setEnviando(true);
    try {
      const r = await enviarMensagem({
        channelId: teste.channelId,
        body: teste.body.trim(),
        to: teste.to.trim() || undefined,
        dedupeKey: `smoke:${teste.channelId}:${Date.now()}`,
      });
      toast({
        title: r.deduplicado ? "Mensagem já registrada" : "Mensagem enviada",
        description: r.provider_message_id ? `ID do provedor: ${r.provider_message_id}` : undefined,
      });
      setTeste(null);
    } catch (e) {
      toast({ variant: "destructive", title: "Falha no envio", description: (e as Error).message });
    } finally {
      setEnviando(false);
    }
  };

  if (erro) return <DataError message={erro} onRetry={recarregar} />;

  return (
    <div className="space-y-5">
      <div className="flex items-start gap-3">
        <MessageSquare className="h-5 w-5 text-primary mt-0.5" />
        <div>
          <h3 className="text-base font-semibold text-foreground">Canais de mensagem</h3>
          <p className="text-xs text-muted-foreground">
            WhatsApp Cloud API e SMS pela Twilio. O token fica cifrado no banco e nunca é exibido de volta.
            Informe o secret <code className="font-mono">MESSAGE_SECRET_KEY</code> no projeto Supabase para
            habilitar o envio.
          </p>
        </div>
      </div>

      {carregando ? (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Carregando canais…
        </div>
      ) : canais.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nenhum canal cadastrado ainda.</p>
      ) : (
        <ul className="space-y-2">
          {canais.map((canal) => (
            <li
              key={canal.id}
              className="flex flex-wrap items-center gap-3 rounded-lg border border-border/30 bg-secondary/20 px-3 py-2"
            >
              <Badge variant={canal.channel === "whatsapp" ? "default" : "secondary"}>
                {ROTULO_CANAL[canal.channel]}
              </Badge>
              <span className="text-sm font-medium text-foreground">{canal.name}</span>
              <span className="text-xs font-mono text-muted-foreground">{canal.account_ref}</span>
              {canal.from_number && (
                <span className="text-xs text-muted-foreground">de {canal.from_number}</span>
              )}
              {canal.secret_hint && (
                <span className="text-xs text-muted-foreground">token ••••{canal.secret_hint}</span>
              )}
              <div className="ml-auto flex items-center gap-3">
                <div className="flex items-center gap-2">
                  <Power className="h-3.5 w-3.5 text-muted-foreground" />
                  <Switch
                    checked={canal.is_active}
                    onCheckedChange={(v) => alternarAtivo.mutate({ id: canal.id, ativo: v })}
                    aria-label={`Ativar ${canal.name}`}
                  />
                </div>
                <Button variant="ghost" size="sm" onClick={() => iniciarEdicao(canal)}>
                  Editar
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="gap-1 text-destructive"
                  onClick={() => {
                    if (confirm(`Remover o canal ${canal.name}? Os envios param imediatamente.`)) {
                      remover.mutate(canal.id);
                    }
                  }}
                >
                  <Trash2 className="h-3.5 w-3.5" /> Remover
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="gap-1"
                  onClick={() =>
                    setTeste({ channelId: canal.id, to: canal.from_number ?? "", body: "" })
                  }
                >
                  <Send className="h-3.5 w-3.5" /> Testar
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {teste && (
        <div className="rounded-lg border border-primary/30 bg-primary/5 p-4 space-y-3">
          <p className="text-sm font-medium text-foreground">Envio de teste</p>
          <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
            <div className="space-y-1">
              <Label htmlFor="teste-to">Destino (E.164)</Label>
              <Input
                id="teste-to"
                placeholder="+5511999999999"
                value={teste.to}
                onChange={(e) => setTeste({ ...teste, to: e.target.value })}
              />
              <p className="text-[11px] text-muted-foreground">Vazio = telefone do seu perfil.</p>
            </div>
            <div className="space-y-1">
              <Label htmlFor="teste-body">Mensagem</Label>
              <Input
                id="teste-body"
                placeholder="Teste de integração do canal"
                value={teste.body}
                onChange={(e) => setTeste({ ...teste, body: e.target.value })}
              />
            </div>
          </div>
          <div className="flex gap-2">
            <Button size="sm" className="gap-1" onClick={testar} disabled={enviando || !teste.body.trim()}>
              {enviando ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
              Enviar teste
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setTeste(null)}>
              Cancelar
            </Button>
          </div>
        </div>
      )}

      <div className="rounded-lg border border-border/30 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <p className="text-sm font-medium text-foreground">
            {form.id ? "Editar canal" : "Novo canal"}
          </p>
          <Button variant="ghost" size="sm" className="gap-1" onClick={iniciarNovo}>
            <Plus className="h-3.5 w-3.5" /> Limpar
          </Button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1">
            <Label htmlFor="canal-tipo">Provedor</Label>
            <select
              id="canal-tipo"
              className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
              value={form.channel}
              onChange={(e) => setForm({ ...form, channel: e.target.value as MessageChannelKind })}
            >
              <option value="whatsapp">WhatsApp (Cloud API)</option>
              <option value="sms">SMS (Twilio)</option>
            </select>
          </div>
          <div className="space-y-1">
            <Label htmlFor="canal-nome">Nome</Label>
            <Input
              id="canal-nome"
              placeholder="Comercial"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="canal-conta">
              {form.channel === "whatsapp" ? "Phone number ID" : "Account SID"}
            </Label>
            <Input
              id="canal-conta"
              placeholder={form.channel === "whatsapp" ? "1099..." : "AC..."}
              value={form.account_ref}
              onChange={(e) => setForm({ ...form, account_ref: e.target.value })}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="canal-de">
              {form.channel === "whatsapp" ? "Número WABA (opcional)" : "Número de origem"}
            </Label>
            <Input
              id="canal-de"
              placeholder="+5511999999999"
              value={form.from_number}
              onChange={(e) => setForm({ ...form, from_number: e.target.value })}
            />
          </div>
          <div className="space-y-1 sm:col-span-2">
            <Label htmlFor="canal-token">
              {form.channel === "whatsapp" ? "Access token da Meta" : "Auth token da Twilio"}
            </Label>
            <Input
              id="canal-token"
              type="password"
              autoComplete="new-password"
              placeholder={form.id ? "Deixe vazio para manter o token atual" : "Cole o token"}
              value={form.secret}
              onChange={(e) => setForm({ ...form, secret: e.target.value })}
            />
            <p className="text-[11px] text-muted-foreground flex items-center gap-1">
              <ShieldCheck className="h-3 w-3" /> Cifrado com pgcrypto antes de gravar; a tela nunca lê o token de volta.
            </p>
          </div>
        </div>

        <Button size="sm" onClick={submeter} disabled={salvar.isPending}>
          {salvar.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" />}
          {form.id ? "Salvar alterações" : "Cadastrar canal"}
        </Button>
      </div>
    </div>
  );
}