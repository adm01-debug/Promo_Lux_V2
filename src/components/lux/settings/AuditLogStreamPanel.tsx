import { useState } from "react";
import { Activity, Loader2, Plus, Trash2, ShieldCheck, Power, Play, CheckCircle2, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { DataError } from "@/components/lux/DataError";
import {
  useAuditLogStreams,
  entregarStreamAgora,
  FORMATOS_STREAM,
  type AuditStream,
  type AuditStreamDelivery,
  type FormatoStream,
} from "@/hooks/useAuditLogStreams";
import { toast } from "@/hooks/use-toast";

interface FormState {
  id: string | null;
  name: string;
  endpointUrl: string;
  format: FormatoStream;
  authHeaderName: string;
  authValue: string;
  filtersActions: string;
  filtersTables: string;
}

const FORM_VAZIO: FormState = {
  id: null,
  name: "",
  endpointUrl: "",
  format: "ndjson",
  authHeaderName: "Authorization",
  authValue: "",
  filtersActions: "",
  filtersTables: "",
};

const STATUS_ENTREGA: Record<AuditStreamDelivery["status"], { rotulo: string; classe: string }> = {
  sent: { rotulo: "Enviado", classe: "text-success-text" },
  empty: { rotulo: "Sem novidades", classe: "text-muted-foreground" },
  failed: { rotulo: "Falhou", classe: "text-destructive" },
  blocked: { rotulo: "Bloqueado", classe: "text-warning-text" },
};

function separarLista(bruto: string): string[] {
  return bruto
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);
}

/**
 * H10 — stream contínuo do audit log para SIEM externo.
 *
 * O segredo do endpoint é enviado uma única vez e cifrado por `audit_stream_save`;
 * a tela mostra apenas os 4 últimos dígitos. A entrega em si roda na edge
 * `audit-stream-runner` (cron a cada 5 min), que mascara PII antes de enviar.
 */
export function AuditLogStreamPanel() {
  const { streams, entregasPorStream, carregando, erro, recarregar, salvar, alternarAtivo, remover } =
    useAuditLogStreams();
  const [form, setForm] = useState<FormState>(FORM_VAZIO);
  const [enviando, setEnviando] = useState<string | null>(null);

  const iniciarEdicao = (stream: AuditStream) =>
    setForm({
      id: stream.id,
      name: stream.name,
      endpointUrl: stream.endpoint_url,
      format: stream.format,
      authHeaderName: stream.auth_header_name,
      authValue: "",
      filtersActions: (stream.filters_actions ?? []).join(", "),
      filtersTables: (stream.filters_tables ?? []).join(", "),
    });

  const submeter = async () => {
    if (!form.name.trim() || !form.endpointUrl.trim()) {
      toast({ variant: "destructive", title: "Preencha o nome e a URL do endpoint" });
      return;
    }
    if (!/^https?:\/\//i.test(form.endpointUrl.trim())) {
      toast({ variant: "destructive", title: "A URL precisa começar com https://" });
      return;
    }
    await salvar.mutateAsync({
      id: form.id,
      name: form.name.trim(),
      endpointUrl: form.endpointUrl.trim(),
      format: form.format,
      authHeaderName: form.authHeaderName.trim() || "Authorization",
      authValue: form.authValue.trim() || null,
      filtersActions: separarLista(form.filtersActions),
      filtersTables: separarLista(form.filtersTables),
    });
    setForm(FORM_VAZIO);
  };

  const enviarAgora = async (streamId: string) => {
    setEnviando(streamId);
    try {
      const r = await entregarStreamAgora(streamId);
      const proprio = r.proprio;
      if (!proprio || proprio.status === "empty") {
        toast({ title: "Nada novo para enviar" });
      } else if (proprio.status === "sent") {
        toast({
          title: `Enviado (HTTP ${proprio.http_status ?? 200})`,
          description: `${proprio.row_count} evento(s) entregues ao SIEM.`,
        });
      } else {
        toast({
          variant: "destructive",
          title: proprio.status === "blocked" ? "Endpoint bloqueado" : "Falha na entrega",
          description: proprio.error ?? undefined,
        });
      }
      recarregar();
    } catch (e) {
      toast({ variant: "destructive", title: "Falha ao enviar", description: (e as Error).message });
    } finally {
      setEnviando(null);
    }
  };

  if (erro) return <DataError message={erro} onRetry={recarregar} />;

  return (
    <div className="space-y-5">
      <div className="flex items-start gap-3">
        <Activity className="h-5 w-5 text-primary mt-0.5" />
        <div>
          <h3 className="text-base font-semibold text-foreground">Stream de auditoria (SIEM)</h3>
          <p className="text-xs text-muted-foreground">
            Entrega contínua do audit log para um endpoint externo (Splunk, QRadar, Datadog…). A cada 5 minutos
            os eventos novos são mascarados (PII) e enviados assinados com HMAC-SHA256 no cabeçalho{" "}
            <code className="font-mono">X-Lux-Signature</code>. O cursor só avança quando o endpoint responde 2xx.
          </p>
        </div>
      </div>

      {carregando ? (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Carregando streams…
        </div>
      ) : streams.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nenhum stream configurado ainda.</p>
      ) : (
        <ul className="space-y-2">
          {streams.map((stream) => {
            const entregas = entregasPorStream[stream.id] ?? [];
            const ultima = entregas[0] ?? null;
            return (
              <li key={stream.id} className="rounded-lg border border-border/30 bg-secondary/20 px-3 py-2 space-y-2">
                <div className="flex flex-wrap items-center gap-3">
                  <Badge variant="outline">{(stream.format ?? "ndjson").toUpperCase()}</Badge>
                  <span className="text-sm font-medium text-foreground">{stream.name}</span>
                  <span className="text-xs font-mono text-muted-foreground truncate max-w-[24rem]">
                    {stream.endpoint_url}
                  </span>
                  {stream.auth_hint && (
                    <span className="text-xs text-muted-foreground">segredo ••••{stream.auth_hint}</span>
                  )}
                  {stream.failure_count > 0 && (
                    <Badge variant="destructive">{stream.failure_count} falha(s)</Badge>
                  )}
                  {ultima && (
                    <span className={`text-xs flex items-center gap-1 ${STATUS_ENTREGA[ultima.status].classe}`}>
                      {ultima.status === "sent" ? <CheckCircle2 className="h-3 w-3" /> : <XCircle className="h-3 w-3" />}
                      {STATUS_ENTREGA[ultima.status].rotulo}
                      {ultima.row_count > 0 ? ` • ${ultima.row_count} evento(s)` : ""}
                    </span>
                  )}
                  <div className="ml-auto flex items-center gap-3">
                    <div className="flex items-center gap-2">
                      <Power className="h-3.5 w-3.5 text-muted-foreground" />
                      <Switch
                        checked={stream.is_active}
                        onCheckedChange={(v) => alternarAtivo.mutate({ id: stream.id, ativo: v })}
                        aria-label={`Ativar ${stream.name}`}
                      />
                    </div>
                    <Button variant="ghost" size="sm" onClick={() => iniciarEdicao(stream)}>
                      Editar
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="gap-1 text-destructive"
                      onClick={() => {
                        if (confirm(`Remover o stream ${stream.name}? O histórico de entregas é apagado.`)) {
                          remover.mutate(stream.id);
                        }
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Remover
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="gap-1"
                      onClick={() => enviarAgora(stream.id)}
                      disabled={enviando === stream.id}
                    >
                      {enviando === stream.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Play className="h-3.5 w-3.5" />
                      )}
                      Enviar agora
                    </Button>
                  </div>
                </div>

                {(stream.filters_actions.length > 0 || stream.filters_tables.length > 0) && (
                  <p className="text-[11px] text-muted-foreground">
                    Filtros:
                    {stream.filters_actions.length > 0 && ` ações [${stream.filters_actions.join(", ")}]`}
                    {stream.filters_tables.length > 0 && ` tabelas [${stream.filters_tables.join(", ")}]`}
                  </p>
                )}

                {entregas.length > 0 && (
                  <details className="text-[11px] text-muted-foreground">
                    <summary className="cursor-pointer">Últimas entregas</summary>
                    <ul className="mt-1 space-y-0.5">
                      {entregas.map((e) => (
                        <li key={e.id} className="flex flex-wrap items-center gap-2">
                          <span className="font-mono">{new Date(e.created_at).toLocaleString("pt-BR")}</span>
                          <span className={STATUS_ENTREGA[e.status].classe}>{STATUS_ENTREGA[e.status].rotulo}</span>
                          <span>{e.row_count} evento(s)</span>
                          {e.http_status != null && <span>HTTP {e.http_status}</span>}
                          {e.duration_ms != null && <span>{e.duration_ms} ms</span>}
                          {e.error && <span className="text-destructive truncate max-w-[20rem]">{e.error}</span>}
                        </li>
                      ))}
                    </ul>
                  </details>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <div className="rounded-lg border border-border/30 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <p className="text-sm font-medium text-foreground">{form.id ? "Editar stream" : "Novo stream"}</p>
          <Button variant="ghost" size="sm" className="gap-1" onClick={() => setForm(FORM_VAZIO)}>
            <Plus className="h-3.5 w-3.5" /> Limpar
          </Button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1">
            <Label htmlFor="stream-nome">Nome</Label>
            <Input
              id="stream-nome"
              placeholder="Splunk produção"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="stream-formato">Formato</Label>
            <select
              id="stream-formato"
              className="h-9 w-full rounded-md border border-input bg-background px-2 text-sm"
              value={form.format}
              onChange={(e) => setForm({ ...form, format: e.target.value as FormatoStream })}
            >
              {FORMATOS_STREAM.map((f) => (
                <option key={f.valor} value={f.valor}>
                  {f.rotulo}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1 sm:col-span-2">
            <Label htmlFor="stream-url">URL do endpoint (HTTPS)</Label>
            <Input
              id="stream-url"
              placeholder="https://siem.empresa.com/ingest/promo-lux"
              value={form.endpointUrl}
              onChange={(e) => setForm({ ...form, endpointUrl: e.target.value })}
            />
            <p className="text-[11px] text-muted-foreground">
              Hosts internos, loopback e metadata são recusados por proteção contra SSRF.
            </p>
          </div>
          <div className="space-y-1">
            <Label htmlFor="stream-header">Cabeçalho de autenticação</Label>
            <Input
              id="stream-header"
              placeholder="Authorization"
              value={form.authHeaderName}
              onChange={(e) => setForm({ ...form, authHeaderName: e.target.value })}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="stream-segredo">Valor do cabeçalho</Label>
            <Input
              id="stream-segredo"
              type="password"
              autoComplete="new-password"
              placeholder={form.id ? "Deixe vazio para manter o atual" : "Bearer ..."}
              value={form.authValue}
              onChange={(e) => setForm({ ...form, authValue: e.target.value })}
            />
            <p className="text-[11px] text-muted-foreground flex items-center gap-1">
              <ShieldCheck className="h-3 w-3" /> Cifrado com pgcrypto; a tela nunca lê o valor de volta.
            </p>
          </div>
          <div className="space-y-1">
            <Label htmlFor="stream-acoes">Filtrar ações (vazio = todas)</Label>
            <Input
              id="stream-acoes"
              placeholder="delete, update"
              value={form.filtersActions}
              onChange={(e) => setForm({ ...form, filtersActions: e.target.value })}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="stream-tabelas">Filtrar tabelas (vazio = todas)</Label>
            <Input
              id="stream-tabelas"
              placeholder="companies, deals"
              value={form.filtersTables}
              onChange={(e) => setForm({ ...form, filtersTables: e.target.value })}
            />
          </div>
        </div>

        <Button size="sm" onClick={submeter} disabled={salvar.isPending}>
          {salvar.isPending && <Loader2 className="h-3.5 w-3.5 animate-spin mr-1" />}
          {form.id ? "Salvar alterações" : "Cadastrar stream"}
        </Button>
      </div>
    </div>
  );
}