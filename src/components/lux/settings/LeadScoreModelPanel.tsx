import { Brain, Loader2, RefreshCw, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  FEATURE_LABEL,
  useLeadScoreModel,
  useRefreshOrgScores,
  useTrainLeadScoreModel,
} from "@/hooks/useLeadScoreModel";

const dataFmt = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" });
const numFmt = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 3 });

/** Modelo de lead score treinado com os deals fechados da organizacao (I2). */
export function LeadScoreModelPanel() {
  const { data: modelo, isLoading, error } = useLeadScoreModel();
  const treinar = useTrainLeadScoreModel();
  const recalcular = useRefreshOrgScores();

  const pesos = modelo
    ? Object.entries(modelo.pesos)
        .filter(([chave]) => chave in FEATURE_LABEL)
        .sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))
    : [];
  const maiorPeso = pesos.reduce((max, [, p]) => Math.max(max, Math.abs(p)), 0);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base">
          <Brain className="h-4 w-4" aria-hidden />
          Modelo de lead score
          {modelo && <Badge variant="secondary">{modelo.versao}</Badge>}
        </CardTitle>
        <CardDescription>
          Os pesos sao aprendidos dos deals ganhos e perdidos da sua organizacao. Sem modelo treinado, o score
          continua vindo da regra padrao (cargo, canais e recencia do contato).
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {isLoading && <Skeleton className="h-24 w-full" />}

        {error && (
          <p className="flex items-center gap-2 text-sm text-destructive">
            <AlertTriangle className="h-4 w-4" aria-hidden />
            Falha ao carregar o modelo: {error.message}
          </p>
        )}

        {!isLoading && !error && !modelo && (
          <div className="space-y-2 text-sm text-muted-foreground">
            <p>
              Nenhum modelo treinado ainda. Sao necessarios ao menos <strong>5 deals ganhos</strong> e{" "}
              <strong>5 perdidos</strong> com contatos vinculados a empresa.
            </p>
            <p>Enquanto isso, os contatos usam a regra padrao de pontuacao.</p>
          </div>
        )}

        {modelo && (
          <>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div>
                <p className="text-xs text-muted-foreground">Amostra</p>
                <p className="text-lg font-semibold">{numFmt.format(modelo.amostra_n)}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Ganhos / perdidos</p>
                <p className="text-lg font-semibold">
                  {modelo.positivos} / {modelo.negativos}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Limiar de "hot"</p>
                <p className="text-lg font-semibold">{modelo.limiar}</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Treinado em</p>
                <p className="text-sm font-medium">{dataFmt.format(new Date(modelo.treinado_em))}</p>
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">Acuracia no conjunto de treino</span>
                <span className="font-medium">{Math.round((modelo.acuracia ?? 0) * 100)}%</span>
              </div>
              <Progress value={(modelo.acuracia ?? 0) * 100} className="h-2" />
            </div>

            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Sinal</TableHead>
                  <TableHead className="text-right">Peso aprendido</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pesos.map(([chave, peso]) => (
                  <TableRow key={chave}>
                    <TableCell className="text-sm">{FEATURE_LABEL[chave]}</TableCell>
                    <TableCell className="text-right text-sm tabular-nums">
                      <span className={peso >= 0 ? "text-emerald-600 dark:text-emerald-500" : "text-destructive"}>
                        {peso > 0 ? "+" : ""}
                        {numFmt.format(peso)}
                      </span>
                      <span className="ml-2 inline-block h-1.5 w-16 rounded bg-muted align-middle">
                        <span
                          className={peso >= 0 ? "block h-full rounded bg-emerald-500" : "block h-full rounded bg-destructive"}
                          style={{ width: maiorPeso > 0 ? `${(Math.abs(peso) / maiorPeso) * 100}%` : "0%" }}
                        />
                      </span>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </>
        )}

        <div className="flex flex-wrap gap-2">
          <Button onClick={() => treinar.mutate()} disabled={treinar.isPending || recalcular.isPending}>
            {treinar.isPending ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />
            ) : (
              <Brain className="mr-2 h-4 w-4" aria-hidden />
            )}
            {modelo ? "Retreinar modelo" : "Treinar modelo"}
          </Button>
          <Button variant="outline" onClick={() => recalcular.mutate()} disabled={treinar.isPending || recalcular.isPending}>
            {recalcular.isPending ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />
            ) : (
              <RefreshCw className="mr-2 h-4 w-4" aria-hidden />
            )}
            Recalcular scores
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}