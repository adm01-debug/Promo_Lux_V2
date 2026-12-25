import { useResetOnChange } from "@/hooks/useSyncedState";
import { useConfirmarAcao } from "@/hooks/useConfirmarAcao";
import { Loader2, ShieldCheck, TriangleAlert, Wallet } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { PainelComEstado } from "@/components/lux/monitoring/PainelComEstado";
import { budgetUsagePercent, useOrgCreditBudget } from "@/hooks/useOrgCreditBudget";
import { usePermissions } from "@/hooks/usePermissions";

const numberFormat = new Intl.NumberFormat("pt-BR");

/**
 * Teto mensal de crédito pago da organização (etapa 151, achado G18-2).
 *
 * Informação e decisão de custo: só administrador vê e altera. Sem teto
 * definido, a organização opera como antes desta etapa — definir um teto é o
 * que liga a recusa das chamadas pagas que o ultrapassariam.
 */
export function OrgCreditBudgetCard() {
  const confirmarAcao = useConfirmarAcao();
  const { isAdmin } = usePermissions();
  const { budget, isLoading, isError, refetch, saveBudget } = useOrgCreditBudget();
  // O campo comeca do teto gravado e so passa a existir quando ele muda.
  const [valor, setValor] = useResetOnChange(
    `${budget?.configured}|${budget?.monthlyLimit}`,
    () => (budget?.configured && budget.monthlyLimit !== null ? String(budget.monthlyLimit) : ""),
  );

  if (!isAdmin) return null;

  const percent = budget ? budgetUsagePercent(budget) : null;
  const parsed = Number(valor);
  const valorValido = valor.trim() !== "" && Number.isInteger(parsed) && parsed >= 0;

  return (
    <Card>
      <CardHeader className="gap-2">
        <CardTitle className="flex items-center gap-2 text-base">
          <Wallet className="h-4 w-4 text-primary" aria-hidden="true" />
          Teto de crédito do mês
        </CardTitle>
        <CardDescription>
          Enquanto não houver teto, nada limita o gasto com integrações pagas. Com
          teto definido, a chamada que passaria do limite é recusada com mensagem
          clara — e a verificação que falha também recusa, para o teto não
          desaparecer em silêncio.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <PainelComEstado
          carregando={isLoading}
          falhou={isError}
          mensagemErro="Não foi possível carregar o teto de crédito desta organização."
          aoTentarNovamente={() => refetch()}
        >
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              {budget?.configured ? (
                <>
                  <Badge variant={budget.exceeded ? "destructive" : "secondary"} className="gap-1">
                    {budget.exceeded ? (
                      <TriangleAlert className="h-3 w-3" aria-hidden="true" />
                    ) : (
                      <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                    )}
                    {budget.exceeded ? "Teto atingido" : "Teto ativo"}
                  </Badge>
                  <span className="text-sm tabular-nums text-muted-foreground">
                    {numberFormat.format(budget.usedCredits)} de{" "}
                    {numberFormat.format(budget.monthlyLimit ?? 0)} crédito(s) ·{" "}
                    {numberFormat.format(budget.remainingCredits ?? 0)} restante(s)
                  </span>
                </>
              ) : (
                <>
                  <Badge variant="outline">Sem teto</Badge>
                  <span className="text-sm tabular-nums text-muted-foreground">
                    {numberFormat.format(budget?.usedCredits ?? 0)} crédito(s) gastos neste mês
                  </span>
                </>
              )}
            </div>

            {percent !== null && <Progress value={percent} aria-label="Consumo do teto" />}

            <div className="flex flex-wrap items-end gap-2">
              <div className="space-y-1.5">
                <Label htmlFor="org-credit-budget" className="text-xs">
                  Teto mensal (créditos)
                </Label>
                <Input
                  id="org-credit-budget"
                  inputMode="numeric"
                  className="w-40"
                  value={valor}
                  onChange={(e) => setValor(e.target.value.replace(/[^\d]/g, ""))}
                  placeholder="sem teto"
                />
              </div>
              <Button
                size="sm"
                className="gap-2"
                disabled={!valorValido || saveBudget.isPending}
                onClick={() => saveBudget.mutate(parsed)}
              >
                {saveBudget.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : null}
                Salvar teto
              </Button>
              {budget?.configured && (
                <Button
                  variant="outline"
                  size="sm"
                  disabled={saveBudget.isPending}
                  onClick={() => void confirmarAcao(
                    {
                      titulo: "Remover o teto de créditos?",
                      descricao: "Sem teto, a coleta volta a consumir créditos sem limite diário.",
                      rotulo: "Remover teto",
                    },
                    () => saveBudget.mutate(null),
                  )}
                >
                  Remover teto
                </Button>
              )}
            </div>
          </div>
        </PainelComEstado>
      </CardContent>
    </Card>
  );
}
