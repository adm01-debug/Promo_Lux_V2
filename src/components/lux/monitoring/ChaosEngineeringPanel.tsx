import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { Zap, Activity, ShieldAlert } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { DataError } from "@/components/lux/DataError";
import { EmptyState } from "@/components/lux/EmptyState";
import { PermissionGate } from "@/components/lux/permissions/PermissionGate";
import { useConfirmarAcao } from "@/hooks/useConfirmarAcao";
import { traduzirErroTecnico } from "@/lib/mensagensDeErro";

interface FeatureFlag {
  id: string;
  is_enabled: boolean;
  updated_at: string;
}

export function ChaosEngineeringPanel() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const confirmar = useConfirmarAcao();

  const {
    data: flag,
    error: flagError,
    refetch: refetchFlag,
  } = useQuery({
    queryKey: ["chaos-scrape-flag"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("feature_flags")
        .select("id, is_enabled, updated_at")
        .eq("flag_key", "chaos_scrape_enabled")
        .is("organization_id", null)
        .maybeSingle();
      if (error) throw error;
      return data as FeatureFlag | null;
    },
  });

  const {
    data: recent,
    error: recentError,
    refetch: refetchRecent,
  } = useQuery({
    queryKey: ["chaos-recent-events"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("automation_execution_logs")
        .select("id, status, message, created_at")
        .eq("failure_reason", "chaos_synthetic")
        .order("created_at", { ascending: false })
        .limit(20);
      if (error) throw error;
      return data ?? [];
    },
    refetchInterval: 15000,
  });

  const toggle = useMutation({
    mutationFn: async (enabled: boolean) => {
      // A linha global de `chaos_scrape_enabled` nunca foi semeada por migration
      // (a de 20260721223228 criou `chaos_web_enabled`, outra flag). Com UPDATE
      // por id o switch ficava desabilitado para sempre, sem dizer por quê;
      // `upsert` cria a linha no primeiro acionamento. O índice único é só em
      // flag_key (feature_flags_flag_key_uk), então a linha é global.
      const { error } = await supabase.from("feature_flags").upsert(
        {
          flag_key: "chaos_scrape_enabled",
          is_enabled: enabled,
          organization_id: null,
          config: {
            description:
              "Etapa 158 — injeta 1% de falhas sintéticas na fila de scraping para validar retry/backoff/DLQ em produção.",
          },
        },
        { onConflict: "flag_key" },
      );
      if (error) throw error;
    },
    onSuccess: (_, enabled) => {
      qc.invalidateQueries({ queryKey: ["chaos-scrape-flag"] });
      toast({
        title: enabled ? "Chaos habilitado" : "Chaos desabilitado",
        description: enabled
          ? "1% das tarefas de scraping receberá falha sintética até você desligar."
          : "Injeção de falhas encerrada.",
        variant: enabled ? "destructive" : "default",
      });
    },
    onError: (err: Error) => toast({
      title: "Erro ao ligar ou desligar o chaos",
      // Etapa 019: sem segundo fator na sessao o banco recusa (policy aal2) e a
      // mensagem crua nao diz ao admin o que fazer.
      description: /row-level security|violates row-level/i.test(err.message)
        ? "Sua sessao precisa ter passado pelo segundo fator para alterar esta flag."
        : err.message,
      variant: "destructive",
    }),
  });

  // Etapa 158: ferramenta que provoca falhas de propósito no sistema. O portão
  // real é a regra do banco: feature_flags só aceita escrita de administrador
  // (supabase/migrations/20261125170000_feature_flags_escrita_admin.sql:32-38).
  // Aqui a interface deixa de oferecer o que o banco vai recusar.
  return (
    <PermissionGate
      entity="integrations"
      action="manage"
      fallback={
        <EmptyState
          icon={ShieldAlert}
          title="Acesso restrito a administradores"
          description="O simulador de falhas injeta erros sintéticos em tarefas reais de produção e só pode ser acionado por administradores do workspace."
        />
      }
    >
    <div className="space-y-4">
      <Card className="glass-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Zap className="h-4 w-4 text-warning-text" />
            Chaos Engineering — Fila de Scraping
          </CardTitle>
          <CardDescription>
            Quando habilitado, o worker injeta 1% de falhas sintéticas (rate limit, unavailable, timeout)
            em tarefas reais para validar que retry/backoff/DLQ estão funcionando em produção.
            Eventos são marcados com <code className="text-xs">metadata.chaos = true</code> e filtrados do SLA.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {flagError ? (
            <DataError
              message={`Falha ao carregar o estado do chaos: ${traduzirErroTecnico((flagError as Error).message)}`}
              onRetry={() => refetchFlag()}
            />
          ) : (
          <div className="flex items-center justify-between rounded-lg border border-border/50 bg-secondary/30 p-3">
            <div>
              <Label htmlFor="chaos-switch" className="text-sm font-medium cursor-pointer">
                chaos_scrape_enabled
              </Label>
              <p className="text-xs text-muted-foreground">
                Status atual: {flag?.is_enabled ? "🔴 ATIVO" : "⚪ desligado"}
              </p>
            </div>
            <Switch
              id="chaos-switch"
              checked={!!flag?.is_enabled}
              onCheckedChange={async (v) => {
                // E093: ligar o Chaos derruba componentes de propósito em
                // produção; exige confirmação explícita a cada vez.
                const ok = await confirmar(
                  v
                    ? {
                        titulo: "Ligar o Chaos em produção?",
                        descricao:
                          "As raspagens passam a falhar de propósito para exercitar a recuperação. " +
                          "Vale para a plataforma inteira até você desligar.",
                        rotulo: "Ligar Chaos",
                      }
                    : {
                        titulo: "Desligar o Chaos?",
                        descricao: "As raspagens voltam ao normal imediatamente.",
                        rotulo: "Desligar Chaos",
                      },
                  () => toggle.mutate(v),
                );
                if (!ok) return;
              }}
              disabled={toggle.isPending}
            />
          </div>
          )}

          <div>
            <p className="text-xs text-muted-foreground mb-2 flex items-center gap-1.5">
              <Activity className="h-3 w-3" /> Últimas injeções (auto-refresh 15s)
            </p>
            {recentError ? (
              <DataError
                message={`Falha ao carregar as injeções recentes: ${traduzirErroTecnico((recentError as Error).message)}`}
                onRetry={() => refetchRecent()}
              />
            ) : (recent?.length ?? 0) === 0 ? (
              <p className="text-xs text-muted-foreground italic">Nenhum evento chaos ainda.</p>
            ) : (
              <div className="space-y-1 max-h-64 overflow-auto">
                {recent!.map((r: { id: string; status: string; message: string | null; created_at: string }) => (
                  <div key={r.id} className="flex items-center gap-2 text-xs border-b border-border/30 py-1.5">
                    <Badge variant="outline" className="text-[10px]">{r.status}</Badge>
                    <span className="text-muted-foreground truncate flex-1">{r.message ?? "-"}</span>
                    <span className="font-mono text-[10px] text-muted-foreground">
                      {new Date(r.created_at).toLocaleTimeString("pt-BR")}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
    </PermissionGate>
  );
}
