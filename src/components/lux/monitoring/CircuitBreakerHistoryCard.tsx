import { useMemo, useState } from "react";
import { History, RefreshCw } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useCircuitBreakerSnapshots } from "@/hooks/useCircuitBreakerAlerts";
import { PainelComEstado } from "./PainelComEstado";
import {
  periodoCoberto,
  resumirPorServico,
  serieDeFalhas,
} from "./circuitBreakerHistory";

const PERIODOS = [
  { horas: 24, rotulo: "Últimas 24 horas" },
  { horas: 72, rotulo: "Últimos 3 dias" },
  { horas: 168, rotulo: "Últimos 7 dias" },
];

/** Teto de linhas por consulta (o PostgREST corta em 1000). */
const LIMITE_DE_LINHAS = 1000;

const CORES = [
  "hsl(var(--primary))",
  "hsl(var(--chart-2, 200 80% 55%))",
  "hsl(var(--chart-3, 320 70% 60%))",
  "hsl(var(--chart-4, 40 90% 55%))",
  "hsl(var(--chart-5, 140 60% 50%))",
];

const ROTULO_DO_ESTADO: Record<string, string> = {
  closed: "Fechado",
  open: "Aberto",
  "half-open": "Meio-aberto",
};

const formatarHora = (iso: string | number) =>
  format(new Date(iso), "dd/MM HH:mm", { locale: ptBR });

/** Histórico dos disjuntores lido de circuit_breaker_snapshots (capturado pelo cron). */
export function CircuitBreakerHistoryCard() {
  const [horas, setHoras] = useState(24);
  const { data, isLoading, isError, error, refetch, isFetching } =
    useCircuitBreakerSnapshots(horas, LIMITE_DE_LINHAS);
  const snapshots = useMemo(() => data ?? [], [data]);
  const resumos = useMemo(() => resumirPorServico(snapshots), [snapshots]);
  const serie = useMemo(() => serieDeFalhas(snapshots), [snapshots]);
  const cobertura = periodoCoberto(snapshots);
  const cortado = snapshots.length >= LIMITE_DE_LINHAS;

  return (
    <Card className="glass-card">
      <CardHeader className="flex flex-row items-start justify-between gap-4 space-y-0">
        <div className="space-y-1">
          <CardTitle className="flex items-center gap-2 text-base">
            <History className="h-4 w-4" aria-hidden="true" />
            Histórico dos disjuntores
          </CardTitle>
          <CardDescription>
            Quanto tempo cada provedor ficou degradado e quantas vezes o
            disjuntor abriu.
          </CardDescription>
        </div>
        <div className="flex items-center gap-2">
          <Select
            value={String(horas)}
            onValueChange={(v) => setHoras(Number(v))}
          >
            <SelectTrigger
              className="h-8 w-[170px] text-xs"
              aria-label="Período do histórico"
            >
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PERIODOS.map((p) => (
                <SelectItem key={p.horas} value={String(p.horas)}>
                  {p.rotulo}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button
            variant="outline"
            size="icon"
            className="h-8 w-8"
            onClick={() => refetch()}
            disabled={isFetching}
            aria-label="Atualizar histórico dos disjuntores"
          >
            <RefreshCw
              className={isFetching ? "h-4 w-4 animate-spin" : "h-4 w-4"}
            />
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <PainelComEstado
          carregando={isLoading}
          falhou={isError}
          mensagemErro={
            error?.message
              ? `Não foi possível carregar o histórico: ${error.message}`
              : "Não foi possível carregar o histórico."
          }
          aoTentarNovamente={() => refetch()}
          esqueleto={
            <div className="h-64 animate-pulse rounded-xl bg-secondary/30" />
          }
          vazio={snapshots.length === 0}
          mensagemVazio="Nenhuma captura dos disjuntores neste período."
        >
          <div className="space-y-4">
            {cobertura && (
              <p className="text-xs text-muted-foreground">
                {snapshots.length} capturas de {formatarHora(cobertura.de)} a{" "}
                {formatarHora(cobertura.ate)}
                {cortado &&
                  " — limite de linhas atingido: o início do período não aparece."}
              </p>
            )}
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left text-xs text-muted-foreground">
                    <th className="py-2 pr-4 font-medium">Serviço</th>
                    <th className="py-2 pr-4 font-medium">Estado atual</th>
                    <th className="py-2 pr-4 font-medium">Tempo degradado</th>
                    <th className="py-2 pr-4 font-medium">Aberturas</th>
                    <th className="py-2 font-medium">Pico de falhas</th>
                  </tr>
                </thead>
                <tbody>
                  {resumos.map((r) => (
                    <tr key={r.servico} className="border-b last:border-0">
                      <td className="py-2 pr-4 font-mono">{r.servico}</td>
                      <td className="py-2 pr-4">
                        <Badge
                          variant={
                            r.ultimoEstado === "closed"
                              ? "outline"
                              : "destructive"
                          }
                        >
                          {ROTULO_DO_ESTADO[r.ultimoEstado] ?? r.ultimoEstado}
                        </Badge>
                      </td>
                      <td className="py-2 pr-4">
                        {Math.round(r.fracaoDegradado * 100)}%
                      </td>
                      <td className="py-2 pr-4">{r.aberturas}</td>
                      <td className="py-2">{r.maxFalhas}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div
              className="h-64"
              aria-label="Falhas por serviço ao longo do tempo"
            >
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={serie}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    className="stroke-border"
                  />
                  <XAxis
                    dataKey="instante"
                    type="number"
                    domain={["dataMin", "dataMax"]}
                    tickFormatter={formatarHora}
                    tick={{ fontSize: 11 }}
                  />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip labelFormatter={(v) => formatarHora(Number(v))} />
                  <Legend />
                  {resumos.map((r, i) => (
                    <Line
                      key={r.servico}
                      type="stepAfter"
                      dataKey={r.servico}
                      name={r.servico}
                      stroke={CORES[i % CORES.length]}
                      dot={false}
                      connectNulls
                    />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </PainelComEstado>
      </CardContent>
    </Card>
  );
}
