import { useState } from "react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { LogIn, RefreshCw, ShieldAlert } from "lucide-react";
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
import {
  TAMANHO_PAGINA,
  useTentativasLogin,
  type FiltroResultado,
  type ResultadoLogin,
} from "@/hooks/useTentativasLogin";

const RESULTADO: Record<
  ResultadoLogin,
  { rotulo: string; variante: "default" | "secondary" | "destructive" | "outline" }
> = {
  sucesso: { rotulo: "Entrou", variante: "secondary" },
  falha: { rotulo: "Não entrou", variante: "destructive" },
  bloqueado: { rotulo: "Bloqueado", variante: "destructive" },
  pendente: { rotulo: "Verificando", variante: "outline" },
};

const METODO: Record<string, string> = {
  password: "senha",
  oauth: "Google",
  otp: "código por e-mail",
  magiclink: "link por e-mail",
  recovery: "recuperação de senha",
  invite: "convite",
};

/** AU13: quem tentou entrar, de onde e se conseguiu. */
export function TentativasLoginPanel() {
  const [horas, setHoras] = useState("168");
  const [resultado, setResultado] = useState<FiltroResultado>("todos");
  const [pagina, setPagina] = useState(0);
  const { data, isLoading, isError, error, isFetching, refetch } = useTentativasLogin(
    Number(horas),
    resultado,
    pagina,
  );
  const linhas = data ?? [];
  const totais = linhas[0];
  const total = totais?.total_linhas ?? 0;
  const ultimaPagina = Math.max(Math.ceil(total / TAMANHO_PAGINA) - 1, 0);
  // Trocar de período filtro ou atualizar o resultado volta para a primeira página:
  // senão a pessoa cai numa página vazia sem entender por quê.
  const trocarFiltro = <T,>(set: (v: T) => void) => (v: T) => {
    set(v);
    setPagina(0);
  };

  return (
    <PermissionGate
      entity="audit_logs"
      action="view"
      fallback={
        <EmptyState
          icon={ShieldAlert}
          title="Acesso restrito a administradores"
          description="As tentativas de login mostram e-mail e IP das pessoas e só podem ser consultadas por administradores do workspace."
        />
      }
    >
      <Card className="glass shadow-sm">
        <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-4 space-y-0">
          <div>
            <CardTitle className="flex items-center gap-2">
              <LogIn className="h-4 w-4" />
              Tentativas de login
            </CardTitle>
            <CardDescription>
              {totais
                ? `No período: ${totais.total_sucesso} entraram, ${totais.total_falha} não entraram e ${totais.total_bloqueado} bloqueio(s).`
                : "Quem tentou entrar, de onde e se conseguiu."}
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Select
              value={resultado}
              onValueChange={trocarFiltro((v: string) => setResultado(v as FiltroResultado))}
            >
              <SelectTrigger className="w-[140px]" aria-label="Resultado">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos</SelectItem>
                <SelectItem value="sucesso">Entrou</SelectItem>
                <SelectItem value="falha">Não entrou</SelectItem>
                <SelectItem value="bloqueado">Bloqueado</SelectItem>
              </SelectContent>
            </Select>
            <Select value={horas} onValueChange={trocarFiltro(setHoras)}>
              <SelectTrigger className="w-[150px]" aria-label="Período">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="24">Últimas 24 h</SelectItem>
                <SelectItem value="168">Últimos 7 dias</SelectItem>
                <SelectItem value="720">Últimos 30 dias</SelectItem>
                <SelectItem value="4320">Últimos 6 meses</SelectItem>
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
              message={
                error instanceof Error ? error.message : "Não foi possível carregar as tentativas de login."
              }
              onRetry={() => void refetch()}
            />
          ) : linhas.length === 0 ? (
            <EmptyState
              icon={LogIn}
              title="Nenhuma tentativa de login"
              description="Ninguém tentou entrar neste período com este filtro."
            />
          ) : (
            <ul className="divide-y">
              {linhas.map((t) => (
                <li key={t.id} className="space-y-1 py-3">
                  <div className="flex items-start justify-between gap-3">
                    <p className="break-all text-sm font-medium">
                      {t.email}
                      {t.conta_existe ? null : (
                        <span className="font-normal text-muted-foreground"> · conta inexistente</span>
                      )}
                    </p>
                    <Badge variant={RESULTADO[t.resultado].variante} className="shrink-0">
                      {RESULTADO[t.resultado].rotulo}
                      {t.repeticoes > 1 ? ` ${t.repeticoes}×` : ""}
                    </Badge>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {format(new Date(t.criado_em), "dd/MM/yyyy HH:mm:ss", { locale: ptBR })} ·{" "}
                    {METODO[t.metodo] ?? t.metodo} · IP {t.ip ?? "não informado"}
                  </p>
                  {t.user_agent ? (
                    <p className="break-all text-xs text-muted-foreground">{t.user_agent}</p>
                  ) : null}
                </li>
              ))}
              {total > TAMANHO_PAGINA ? (
                <li className="flex flex-wrap items-center justify-between gap-3 border-t-0 pt-3">
                  <p className="text-xs text-muted-foreground" aria-live="polite">
                    {pagina * TAMANHO_PAGINA + 1}–{Math.min((pagina + 1) * TAMANHO_PAGINA, total)} de{" "}
                    {total} registro(s)
                  </p>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPagina((p) => Math.max(p - 1, 0))}
                      disabled={pagina === 0 || isFetching}
                    >
                      Anterior
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setPagina((p) => Math.min(p + 1, ultimaPagina))}
                      disabled={pagina >= ultimaPagina || isFetching}
                    >
                      Próxima
                    </Button>
                  </div>
                </li>
              ) : null}
            </ul>
          )}
        </CardContent>
      </Card>
    </PermissionGate>
  );
}
