import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCnpjAutoEnrichSetting } from "@/hooks/useCnpjAutoEnrichSetting";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertCircle, CheckCircle2, KeyRound, RefreshCw, Zap, SearchX } from "lucide-react";
import { toast } from "@/lib/aviso";
import { useCnpjEnrichFailures } from "@/hooks/useCnpjEnrichFailures";
import { describeEnrichFailure } from "@/lib/enrichFailureMessages";
import { DemoNotice } from "@/components/lux/DemoNotice";
import { useDemo } from "@/contexts/demo-context";
import { VoltarAoApp } from "@/components/lux/VoltarAoApp";


interface StatusResponse {
  hasKey: boolean;
  source: "cnpja" | "cnpja_open";
  limitPerMinute: number;
  cache: { total: number; success: number; not_found: number };
  rate: { windowStart: string; requestCount: number; limit: number } | null;
  queue: { pending: number; processing: number; completed: number; failed: number; not_found: number };
}

export default function CnpjSettingsPage() {
  const { isDemoMode } = useDemo();
  const { enabled, setEnabled, canManage, isLoading: carregandoPreferencia, isSaving } = useCnpjAutoEnrichSetting();
  const [status, setStatus] = useState<StatusResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    const { data, error: err } = await supabase.functions.invoke<StatusResponse>("cnpj-settings-status");
    if (err) setError(err.message);
    else setStatus(data ?? null);
    setLoading(false);
  };

  useEffect(() => {
    void (async () => {
      await load();
    })();
  }, []);

  if (isDemoMode) {
    return <DemoNotice area="Enriquecimento por CNPJ" onBack={() => window.location.assign("/")} />;
  }

  return (
    <div className="mx-auto max-w-4xl p-6 space-y-6">
      {/* A-099: rota sem menu lateral — a saída tem de estar na própria tela. */}
      <VoltarAoApp />
      <header>
        <h1 className="text-2xl font-bold tracking-tight">Enriquecimento por CNPJ</h1>
        <p className="text-sm text-muted-foreground">
          Configure as credenciais do CNPJá e o comportamento padrão de enriquecimento automático.
        </p>
      </header>

      {/* Credencial */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <KeyRound className="h-5 w-5" />
            Credencial do CNPJá
          </CardTitle>
          <CardDescription>
            Sem a chave privada, o sistema opera pelo endpoint aberto com limite de <b>5 consultas/min</b>.
            Configurando a chave, o limite passa para o plano contratado (padrão 60/min).
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {loading ? (
            <Skeleton className="h-16 w-full" />
          ) : error ? (
            <div className="flex items-center gap-2 text-destructive text-sm">
              <AlertCircle className="h-4 w-4" /> {error}
            </div>
          ) : status ? (
            <div className="flex flex-wrap items-center gap-3">
              {status.hasKey ? (
                <Badge className="bg-emerald-500/15 text-emerald-500 border-emerald-500/30">
                  <CheckCircle2 className="mr-1 h-3.5 w-3.5" /> Chave configurada
                </Badge>
              ) : (
                <Badge variant="outline" className="border-amber-500/50 text-amber-500">
                  <AlertCircle className="mr-1 h-3.5 w-3.5" /> Sem chave privada
                </Badge>
              )}
              <Badge variant="secondary">Endpoint: {status.source === "cnpja" ? "api.cnpja.com" : "open.cnpja.com"}</Badge>
              <Badge variant="secondary">
                <Zap className="mr-1 h-3.5 w-3.5" /> Limite: {status.limitPerMinute}/min
              </Badge>
              <Button variant="ghost" size="sm" onClick={load} className="ml-auto">
                <RefreshCw className="mr-1 h-4 w-4" /> Atualizar
              </Button>
            </div>
          ) : null}

          <div className="rounded-md border border-border/50 bg-muted/30 p-4 text-sm space-y-2">
            <p className="font-medium">Como configurar a chave</p>
            <ol className="list-decimal ml-5 space-y-1 text-muted-foreground">
              <li>Obtenha uma chave em <span className="font-mono">cnpja.com</span> (menu Minha conta → API).</li>
              <li>
                Peça ao assistente:{" "}
                <span className="font-mono bg-background/60 px-1.5 py-0.5 rounded">
                  "salve minha chave CNPJá como CNPJA_API_KEY"
                </span>
                . Um formulário seguro será aberto para você colar o valor.
              </li>
              <li>Volte a esta tela e clique em <b>Atualizar</b> para confirmar o status.</li>
            </ol>
            <p className="text-xs text-muted-foreground">
              A chave nunca sai do backend — ela é lida apenas pelas edge functions <span className="font-mono">cnpj-enrich</span> e <span className="font-mono">cnpj-enrich-worker</span>.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Comportamento */}
      <Card>
        <CardHeader>
          <CardTitle>Enriquecimento automático</CardTitle>
          <CardDescription>
            Quando ativo, ao digitar um CNPJ válido no formulário de nova empresa o sistema consulta o CNPJá
            automaticamente e preenche razão social, endereço, CNAE e sócios.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-between rounded-md border border-border/50 p-4">
            <div>
              <p className="font-medium">Auto-preencher ao detectar CNPJ válido</p>
              <p className="text-xs text-muted-foreground">
                Chave da organização (A-114): vale para todos os membros e aparelhos. Respeita cache local e a
                fila de reprocessamento.
              </p>
              {!carregandoPreferencia && !canManage && (
                <p className="text-xs text-muted-foreground mt-1">
                  Só um administrador da organização pode mudar este interruptor.
                </p>
              )}
            </div>
            <Switch
              checked={enabled}
              disabled={carregandoPreferencia || isSaving || !canManage}
              onCheckedChange={(v) => {
                void setEnabled(v)
                  .then(() => {
                    toast.success(
                      v
                        ? "Auto-enriquecimento ativado para a organização"
                        : "Auto-enriquecimento desativado para a organização",
                    );
                  })
                  .catch(() => {
                    toast.error("Não foi possível gravar a preferência da organização.");
                  });
              }}
              aria-label="Alternar enriquecimento automático de CNPJ"
            />
          </div>
        </CardContent>
      </Card>

      {/* Etapa 270: por que uma empresa não pôde ser enriquecida */}
      <EnrichFailuresCard />

      {/* Métricas */}
      <Card>
        <CardHeader>
          <CardTitle>Uso & fila</CardTitle>
          <CardDescription>Resumo em tempo real do cache, rate-limit e fila de reprocessamento.</CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {loading || !status ? (
            <>
              {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-20" />)}
            </>
          ) : (
            <>
              <Metric label="Cache — hits válidos" value={status.cache.success} />
              <Metric label="Cache — CNPJs não encontrados" value={status.cache.not_found} />
              <Metric
                label="Janela atual (rpm)"
                value={`${status.rate?.requestCount ?? 0} / ${status.rate?.limit ?? status.limitPerMinute}`}
              />
              <Metric
                label="Fila pendente"
                value={status.queue.pending + status.queue.processing}
                sub={`falhas: ${status.queue.failed}`}
              />
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

/**
 * Lista os enriquecimentos do usuário que não concluíram, com o motivo
 * resumido. O texto cru do provedor nunca aparece — só a tradução de
 * `describeEnrichFailure`.
 */
function EnrichFailuresCard() {
  const { data, isLoading, isError, error, refetch, isFetching } = useCnpjEnrichFailures();
  const failures = data ?? [];

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div>
            <CardTitle className="flex items-center gap-2">
              <SearchX className="h-5 w-5" />
              Empresas que não puderam ser enriquecidas
            </CardTitle>
            <CardDescription>
              Últimas {failures.length > 0 ? failures.length : ""} consultas suas que terminaram sem dados,
              com o motivo em linguagem simples.
            </CardDescription>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => void refetch()}
            disabled={isFetching}
            aria-label="Recarregar lista de enriquecimentos que falharam"
          >
            <RefreshCw className={`mr-1 h-4 w-4 ${isFetching ? "animate-spin" : ""}`} /> Atualizar
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <div className="space-y-2">
            {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-16 w-full" />)}
          </div>
        ) : isError ? (
          <div className="flex items-center gap-2 text-destructive text-sm">
            <AlertCircle className="h-4 w-4 shrink-0" />
            Não foi possível carregar a lista: {error instanceof Error ? error.message : "erro desconhecido"}
          </div>
        ) : failures.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Nenhum enriquecimento seu falhou. Quando um CNPJ não puder ser consultado, o motivo aparece aqui.
          </p>
        ) : (
          <ul className="space-y-2">
            {failures.map((f) => {
              const motivo = describeEnrichFailure(f.status, f.lastError);
              return (
                <li key={f.id} className="rounded-md border border-border/50 p-3">
                  <div className="flex items-start justify-between gap-3 flex-wrap">
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">
                        {f.companyName ?? "Empresa não cadastrada nesta organização"}
                      </p>
                      <p className="text-xs text-muted-foreground font-mono">{f.cnpjFormatted}</p>
                    </div>
                    <Badge
                      variant="outline"
                      className={
                        motivo.severity === "error"
                          ? "border-destructive/50 text-destructive"
                          : "border-amber-500/50 text-amber-500"
                      }
                    >
                      {motivo.title}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">{motivo.description}</p>
                  <p className="text-xs mt-1">{motivo.actionHint}</p>
                  <p className="text-[11px] text-muted-foreground mt-1">
                    {f.attempts} de {f.maxAttempts} tentativas · última em{" "}
                    {new Date(f.updatedAt).toLocaleString("pt-BR")}
                  </p>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

function Metric({ label, value, sub }: { label: string; value: number | string; sub?: string }) {
  return (
    <div className="rounded-md border border-border/50 p-3">
      <p className="text-[11px] uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="text-2xl font-semibold">{value}</p>
      {sub && <p className="text-xs text-muted-foreground mt-1">{sub}</p>}
    </div>
  );
}
