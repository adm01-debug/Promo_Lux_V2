import { useState } from "react";
import { SoAdminDaPlataforma } from "@/components/lux/permissions/SoAdminDaPlataforma";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AlertTriangle, CheckCircle2, Clock, Server } from "lucide-react";
import {
  JANELAS_DE_ROTINA,
  useRotinasHttp,
  useTrabalhadoresDaRaspagem,
  type EstadoDeTrabalhador,
  type ResumoDeRotina,
} from "@/hooks/useRotinasHttp";

/** Lotes vazios seguidos a partir dos quais o trabalhador merece atenção. */
const LOTES_VAZIOS_DE_ALERTA = 5;

function formatarMomento(valor: string | null): string {
  if (!valor) return "—";
  const d = new Date(valor);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
}

function formatarNumero(valor: number): string {
  return Number(valor ?? 0).toLocaleString("pt-BR");
}

function LinhaDeRotina({ rotina }: { rotina: ResumoDeRotina }) {
  const falhas = Number(rotina.falhas ?? 0);
  const chamadas = Number(rotina.chamadas ?? 0);
  const percentual = chamadas > 0 ? Math.round((falhas / chamadas) * 100) : 0;
  return (
    <li className="rounded-md border border-border/60 px-3 py-2">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">{rotina.jobname}</p>
          <p className="text-xs text-muted-foreground">
            {formatarNumero(chamadas)} chamada(s) · última em{" "}
            {formatarMomento(rotina.ultima_chamada)}
          </p>
          {falhas > 0 && (
            <p className="text-xs text-destructive/90">
              {formatarNumero(falhas)} falha(s) ({percentual}%)
              {Number(rotina.timeouts ?? 0) > 0
                ? ` · ${formatarNumero(Number(rotina.timeouts))} por tempo esgotado`
                : ""}
              {" · última em "}
              {formatarMomento(rotina.ultima_falha)}
            </p>
          )}
          {falhas > 0 && rotina.ultimo_erro && (
            <p
              className="truncate text-xs text-muted-foreground"
              title={rotina.ultimo_erro}
            >
              Último erro: {rotina.ultimo_erro}
            </p>
          )}
        </div>
        <Badge
          variant={
            falhas === 0
              ? "secondary"
              : percentual >= 50
                ? "destructive"
                : "outline"
          }
        >
          {falhas === 0
            ? "OK"
            : rotina.ultimo_status
              ? `HTTP ${rotina.ultimo_status}`
              : "Sem resposta"}
        </Badge>
      </div>
    </li>
  );
}

function LinhaDeTrabalhador({
  trabalhador,
}: {
  trabalhador: EstadoDeTrabalhador;
}) {
  const vazios = Number(trabalhador.consecutive_empty_batches ?? 0);
  return (
    <li className="flex items-start justify-between gap-2 rounded-md border border-border/60 px-3 py-2">
      <div className="min-w-0">
        <p className="truncate text-sm font-medium">
          {trabalhador.worker_name}
        </p>
        <p className="text-xs text-muted-foreground">
          Última execução em {formatarMomento(trabalhador.last_run_at)} ·
          próxima prevista para {formatarMomento(trabalhador.next_run_at)}
        </p>
        <p className="text-xs text-muted-foreground">
          Último lote:{" "}
          {formatarNumero(Number(trabalhador.last_batch_size ?? 0))} item(ns) ·{" "}
          {formatarNumero(vazios)} lote(s) vazio(s) seguido(s)
        </p>
      </div>
      <Badge
        variant={vazios >= LOTES_VAZIOS_DE_ALERTA ? "outline" : "secondary"}
      >
        {vazios >= LOTES_VAZIOS_DE_ALERTA ? "Ocioso" : "Ativo"}
      </Badge>
    </li>
  );
}

/**
 * Rotinas HTTP do cron e trabalhadores da raspagem.
 *
 * O cron chama as edge functions por `net.http_post`, que é assíncrono: o
 * pg_cron grava "succeeded" mesmo quando a função responde 500. Quem guarda o
 * resultado real é `cron_http_archive` (7 dias) — eram ~85 mil linhas sem
 * nenhuma tela; a única saída era a notificação de 5xx, com dedupe de 1 h por
 * rotina. Aqui dá para ver qual rotina está quebrando, desde quando e com qual
 * erro. `scrape_worker_state` também não tinha leitor: mostra se o trabalhador
 * da raspagem continua rodando.
 */
export function RotinasHttpPanel() {
  return (
    <SoAdminDaPlataforma area="O acompanhamento das rotinas HTTP">
      <RotinasHttp />
    </SoAdminDaPlataforma>
  );
}

function RotinasHttp() {
  const [horas, setHoras] = useState<number>(JANELAS_DE_ROTINA[0].horas);
  const rotinas = useRotinasHttp(horas);
  const trabalhadores = useTrabalhadoresDaRaspagem();

  const linhas = rotinas.data ?? [];
  const comFalha = linhas.filter((r) => Number(r.falhas ?? 0) > 0);

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-primary" aria-hidden />
            Rotinas HTTP do cron
          </CardTitle>
          <CardDescription>
            Resultado real das edge functions chamadas pelas rotinas agendadas.
            O pg_cron marca a execução como bem-sucedida assim que dispara a
            chamada, então só este arquivo mostra quando a função respondeu erro
            ou estourou o tempo. Guarda 7 dias.
          </CardDescription>
          <div className="flex flex-wrap gap-1.5 pt-2">
            {JANELAS_DE_ROTINA.map((j) => (
              <Button
                key={j.horas}
                size="sm"
                variant={j.horas === horas ? "default" : "outline"}
                onClick={() => setHoras(j.horas)}
                aria-pressed={j.horas === horas}
              >
                {j.rotulo}
              </Button>
            ))}
          </div>
        </CardHeader>
        <CardContent>
          {rotinas.isLoading ? (
            <div className="space-y-2" aria-busy="true">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="h-14 animate-pulse rounded-md bg-muted"
                />
              ))}
            </div>
          ) : rotinas.isError ? (
            <p className="text-sm text-muted-foreground">
              Não foi possível carregar as chamadas HTTP das rotinas
              {rotinas.error instanceof Error
                ? `: ${rotinas.error.message}`
                : "."}
            </p>
          ) : linhas.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Nenhuma chamada HTTP de rotina registrada nesta janela.
            </p>
          ) : (
            <>
              <p className="mb-2 flex items-center gap-2 text-xs text-muted-foreground">
                {comFalha.length === 0 ? (
                  <>
                    <CheckCircle2
                      className="h-4 w-4 text-primary"
                      aria-hidden
                    />
                    {linhas.length} rotina(s) chamadas, nenhuma com falha nesta
                    janela.
                  </>
                ) : (
                  <>
                    <AlertTriangle
                      className="h-4 w-4 text-destructive"
                      aria-hidden
                    />
                    {comFalha.length} de {linhas.length} rotina(s) com falha
                    nesta janela.
                  </>
                )}
              </p>
              <ul className="space-y-2">
                {linhas.map((r) => (
                  <LinhaDeRotina key={r.jobname} rotina={r} />
                ))}
              </ul>
            </>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Server className="h-4 w-4 text-primary" aria-hidden />
            Trabalhadores da raspagem
          </CardTitle>
          <CardDescription>
            Quando cada trabalhador rodou pela última vez, quando roda de novo e
            quantos lotes vazios pegou seguidos.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {trabalhadores.isLoading ? (
            <div className="space-y-2" aria-busy="true">
              {[0, 1].map((i) => (
                <div
                  key={i}
                  className="h-12 animate-pulse rounded-md bg-muted"
                />
              ))}
            </div>
          ) : trabalhadores.isError ? (
            <p className="text-sm text-muted-foreground">
              Não foi possível carregar o estado dos trabalhadores
              {trabalhadores.error instanceof Error
                ? `: ${trabalhadores.error.message}`
                : "."}
            </p>
          ) : (trabalhadores.data ?? []).length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Nenhum trabalhador registrado ainda.
            </p>
          ) : (
            <ul className="space-y-2">
              {(trabalhadores.data ?? []).map((t) => (
                <LinhaDeTrabalhador key={t.worker_name} trabalhador={t} />
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
