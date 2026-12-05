import { useState } from "react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { AlertTriangle, RefreshCw, ShieldAlert } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { EmptyState } from "@/components/lux/EmptyState";
import { DataError } from "@/components/lux/DataError";
import { PermissionGate } from "@/components/lux/permissions/PermissionGate";
import { useErrosCliente, type PeriodoErros } from "@/hooks/useErrosCliente";

/**
 * Item 59 (reverificacao 2026-12-05): o coletor `client_error_reports` gravava
 * desde a etapa 291, mas nao existia tela -- um erro do navegador em producao
 * ficava invisivel. Este painel agrupa por impressao digital (o mesmo erro
 * repetido aparece uma vez) com volume e ultima ocorrencia.
 */
export function ErrosClientePanel() {
  const [periodo, setPeriodo] = useState<PeriodoErros>("7d");
  const { data, isLoading, isError, error, isFetching, refetch } = useErrosCliente(periodo);
  const linhas = data ?? [];
  const totalOcorrencias = linhas.reduce((soma, l) => soma + Number(l.ocorrencias ?? 0), 0);

  return (
    <PermissionGate
      entity="audit_logs"
      action="view"
      fallback={
        <EmptyState
          icon={ShieldAlert}
          title="Acesso restrito a administradores"
          description="Os erros reportados pelo navegador podem conter dados da sessao e so podem ser consultados por administradores do workspace."
        />
      }
    >
    <Card className="glass shadow-sm">
      <CardHeader className="flex flex-row items-start justify-between gap-4 space-y-0">
        <div>
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4" />
            Erros reportados pelo navegador
          </CardTitle>
          <CardDescription>
            {linhas.length === 0 && !isLoading
              ? "Nenhum erro do cliente no periodo."
              : `${linhas.length} tipo(s) de erro e ${totalOcorrencias} ocorrência(s) no periodo.`}
          </CardDescription>
        </div>
        <div className="flex items-center gap-2">
          <Select value={periodo} onValueChange={(v) => setPeriodo(v as PeriodoErros)}>
            <SelectTrigger className="w-[130px]" aria-label="Periodo">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="24h">Últimas 24 h</SelectItem>
              <SelectItem value="7d">Últimos 7 dias</SelectItem>
              <SelectItem value="30d">Últimos 30 dias</SelectItem>
            </SelectContent>
          </Select>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void refetch()}
            disabled={isFetching}
            aria-label="Atualizar"
          >
            <RefreshCw className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`} />
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <p className="text-sm text-muted-foreground">Carregando…</p>
        ) : isError ? (
          <DataError
            message={error instanceof Error ? error.message : "Não foi possível carregar os erros reportados."}
            onRetry={() => void refetch()}
          />
        ) : linhas.length === 0 ? (
          <EmptyState
            icon={AlertTriangle}
            title="Nenhum erro reportado"
            description="O navegador dos usuários não enviou erro não tratado neste período."
          />
        ) : (
          <ul className="divide-y">
            {linhas.map((linha) => (
              <li key={`${linha.origem}:${linha.fingerprint}`} className="py-3 space-y-1">
                <div className="flex items-start justify-between gap-3">
                  <p className="text-sm font-medium break-words">
                    {linha.message ?? "(sem mensagem)"}
                  </p>
                  <Badge variant="destructive" className="shrink-0">
                    {linha.ocorrencias}×
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground">
                  {linha.origem} · última em{" "}
                  {format(new Date(linha.ultima_em), "dd/MM HH:mm", { locale: ptBR })}
                  {linha.usuarios_afetados > 0 ? ` · ${linha.usuarios_afetados} usuário(s)` : ""}
                </p>
                {linha.ultima_url ? (
                  <p className="text-xs text-muted-foreground break-all">{linha.ultima_url}</p>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
    </PermissionGate>
  );
}
