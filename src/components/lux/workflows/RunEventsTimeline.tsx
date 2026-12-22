import { Skeleton } from "@/components/ui/skeleton";
import { DataError } from "@/components/lux/DataError";
import {
  useWorkflowRunEvents,
  LIMITE_DE_EVENTOS,
} from "@/hooks/useWorkflowRunEvents";
import { detalhesDoEvento } from "@/lib/workflowRunEvents";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  CheckCircle2,
  CircleDot,
  Flag,
  Pause,
  Play,
  PlayCircle,
  XCircle,
} from "lucide-react";

const EVENTO: Record<
  string,
  { rotulo: string; cor: string; icone: React.ReactNode }
> = {
  run_claimed: {
    rotulo: "Execução assumida",
    cor: "text-primary",
    icone: <PlayCircle className="h-3.5 w-3.5" />,
  },
  step_started: {
    rotulo: "Passo iniciado",
    cor: "text-primary",
    icone: <Play className="h-3.5 w-3.5" />,
  },
  step_completed: {
    rotulo: "Passo concluído",
    cor: "text-success",
    icone: <CheckCircle2 className="h-3.5 w-3.5" />,
  },
  step_failed: {
    rotulo: "Passo falhou",
    cor: "text-destructive",
    icone: <XCircle className="h-3.5 w-3.5" />,
  },
  run_completed: {
    rotulo: "Execução concluída",
    cor: "text-success",
    icone: <Flag className="h-3.5 w-3.5" />,
  },
  run_failed: {
    rotulo: "Execução falhou",
    cor: "text-destructive",
    icone: <XCircle className="h-3.5 w-3.5" />,
  },
  run_paused: {
    rotulo: "Execução pausada",
    cor: "text-warning",
    icone: <Pause className="h-3.5 w-3.5" />,
  },
  run_resumed: {
    rotulo: "Execução retomada",
    cor: "text-primary",
    icone: <Play className="h-3.5 w-3.5" />,
  },
};

interface RunEventsTimelineProps {
  runId: string;
  /** Só consulta quando a linha do tempo está aberta na tela. */
  ativo: boolean;
}

/**
 * Gap A-108 — linha do tempo passo a passo de uma execução, lida de
 * `workflow_run_events`. Antes desta tela os eventos gravados pelo motor não
 * apareciam em lugar nenhum do produto.
 */
export const RunEventsTimeline = ({ runId, ativo }: RunEventsTimelineProps) => {
  const {
    data: eventos = [],
    isLoading,
    isError,
    refetch,
  } = useWorkflowRunEvents(runId, ativo);

  if (isLoading) {
    return (
      <div className="space-y-2 pl-1" aria-busy="true">
        {[0, 1, 2].map((i) => (
          <Skeleton key={i} className="h-5 w-full" />
        ))}
      </div>
    );
  }
  if (isError) {
    return (
      <DataError
        message="Não foi possível carregar a linha do tempo."
        onRetry={() => void refetch()}
      />
    );
  }
  if (eventos.length === 0) {
    return (
      <p className="text-[11px] text-muted-foreground">
        Nenhum evento registrado para esta execução.
      </p>
    );
  }

  return (
    <div className="space-y-2">
      <ol className="space-y-2 border-l border-border/60 pl-3">
        {eventos.map((evento) => {
          const tipo = EVENTO[evento.event_type] ?? {
            rotulo: evento.event_type,
            cor: "text-muted-foreground",
            icone: <CircleDot className="h-3.5 w-3.5" />,
          };
          const detalhes = detalhesDoEvento(evento);
          return (
            <li key={evento.id} className="relative">
              <span
                className={`absolute -left-[1.18rem] top-0.5 ${tipo.cor}`}
                aria-hidden="true"
              >
                {tipo.icone}
              </span>
              <div className="flex flex-wrap items-baseline gap-x-2">
                <span className={`text-[11px] font-medium ${tipo.cor}`}>
                  {tipo.rotulo}
                </span>
                {evento.step_name && (
                  <span className="text-[11px] text-foreground">
                    {evento.step_name}
                  </span>
                )}
                <span className="text-[11px] text-muted-foreground">
                  {format(new Date(evento.created_at), "dd/MM HH:mm:ss", {
                    locale: ptBR,
                  })}
                </span>
              </div>
              {detalhes.length > 0 && (
                <div className="mt-0.5 flex flex-wrap gap-x-3 gap-y-0.5">
                  {detalhes.map((item) => (
                    <span
                      key={item.rotulo}
                      className={`text-[11px] ${item.rotulo === "Erro" ? "text-destructive" : "text-muted-foreground"}`}
                    >
                      {item.rotulo}:{" "}
                      <span className="font-medium">{item.valor}</span>
                    </span>
                  ))}
                </div>
              )}
            </li>
          );
        })}
      </ol>
      {eventos.length >= LIMITE_DE_EVENTOS && (
        <p className="text-[11px] text-muted-foreground">
          Mostrando os {LIMITE_DE_EVENTOS} primeiros eventos desta execução.
        </p>
      )}
    </div>
  );
};
