import { Building2, Loader2, RefreshCw, Search, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { SUGGESTED_DEPARTMENTS_PT } from "@/lib/lusha/departmentMap";
import { cn } from "@/lib/utils";

type Props = {
  companyName: string;
  setCompanyName: (v: string) => void;
  selectedDepts: Set<string>;
  toggleDept: (d: string) => void;
  crmCompanyId: string;
  setCrmCompanyId: (v: string) => void;
  searchPending: boolean;
  canSearch: boolean;
  onSearch: () => void;
  pendingCount: number;
  enrichPending: boolean;
  onEnrichAll: () => void;
  enrichedCount: number;
  pushPending: boolean;
  onPushAll: () => void;
  contactCount: number;
  pullPending: boolean;
  onPull: () => void;
  crmPronto: boolean;
};

/**
 * Parte 1 do Oráculo: escolha da empresa e departamentos e as ações de busca,
 * enriquecimento e envio ao funil.
 */
export function BuscaDeDecisoresCard({
  companyName,
  setCompanyName,
  selectedDepts,
  toggleDept,
  crmCompanyId,
  setCrmCompanyId,
  searchPending,
  canSearch,
  onSearch,
  pendingCount,
  enrichPending,
  onEnrichAll,
  enrichedCount,
  pushPending,
  onPushAll,
  contactCount,
  pullPending,
  onPull,
  crmPronto,}: Props) {
  return (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-primary" />
              Oracle v2 — Busca de decisores (sem crédito Lusha)
            </CardTitle>
            <CardDescription>
              Selecione a empresa e os departamentos. A automação busca os decisores
              na Lusha (sem consumir crédito) e depois usa o LeadContact para revelar
              e-mail e telefone.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="oracle-company">Empresa</Label>
              <Input
                id="oracle-company"
                placeholder="Ex.: Ambev, Vale, Itaú..."
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                disabled={searchPending}
              />
            </div>

            <div className="space-y-2">
              <Label>Departamentos</Label>
              <div className="flex flex-wrap gap-2">
                {SUGGESTED_DEPARTMENTS_PT.map((d) => {
                  const active = selectedDepts.has(d);
                  return (
                    <Badge
                      key={d}
                      variant={active ? "default" : "outline"}
                      className={cn(
                        "cursor-pointer transition-colors",
                        active ? "bg-primary text-primary-foreground" : "hover:bg-muted",
                      )}
                      onClick={() => toggleDept(d)}
                    >
                      {d}
                    </Badge>
                  );
                })}
              </div>
            </div>


            <div className="space-y-2 rounded-lg border border-dashed p-3">
              <Label className="flex items-center gap-2 text-xs text-muted-foreground">
                <Building2 className="h-3.5 w-3.5" />
                Destino: funil de neg?cios do LUX (a empresa ? opcional)
              </Label>
              <div className="space-y-1">
                <Label htmlFor="crm-company" className="text-xs">Empresa j? cadastrada (opcional)</Label>
                <Input
                  id="crm-company"
                  placeholder="Deixe vazio para usar o dom?nio do e-mail do decisor"
                  value={crmCompanyId}
                  onChange={(e) => setCrmCompanyId(e.target.value)}
                />
                <p className="text-[11px] text-muted-foreground">
                  Os decisores entram como contatos e abrem um neg?cio na primeira etapa do funil.
                </p>
              </div>
            </div>

            <div className="flex gap-2 pt-2">
              <Button onClick={onSearch} disabled={!canSearch} aria-busy={searchPending}>
                {searchPending ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                ) : (
                  <Search className="h-4 w-4 mr-2" />
                )}
                Buscar decisores
              </Button>
              {pendingCount > 0 && (
                <Button
                  variant="secondary"
                  onClick={onEnrichAll}
                  disabled={enrichPending}
                  aria-busy={enrichPending}
                >
                  {enrichPending ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  ) : (
                    <Sparkles className="h-4 w-4 mr-2" />
                  )}
                  Enriquecer {pendingCount} pendente(s)
                </Button>
              )}
              {enrichedCount > 0 && (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <span tabIndex={crmPronto ? -1 : 0}>
                      <Button
                        variant="default"
                        onClick={onPushAll}
                        disabled={pushPending || !crmPronto}
                        aria-busy={pushPending}
                      >
                        {pushPending ? (
                          <Loader2 className="h-4 w-4 animate-spin mr-2" />
                        ) : (
                          <Building2 className="h-4 w-4 mr-2" />
                        )}
                        Enviar {enrichedCount} ao funil
                      </Button>
                    </span>
                  </TooltipTrigger>
                  <TooltipContent side="top" className="max-w-xs text-xs">
                    {crmPronto
                      ? "Cria os contatos enriquecidos desta busca e abre um neg?cio para cada um (limite de 50 por lote)."
                      : "Envio bloqueado. Sua conta precisa estar ligada a uma organiza??o."}
                  </TooltipContent>
                </Tooltip>
              )}
              {contactCount > 0 && (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <span tabIndex={crmPronto ? -1 : 0}>
                      <Button
                        variant="outline"
                        onClick={onPull}
                        disabled={pullPending || !crmPronto}
                        aria-busy={pullPending}
                      >
                        {pullPending ? (
                          <Loader2 className="h-4 w-4 animate-spin mr-2" />
                        ) : (
                          <RefreshCw className="h-4 w-4 mr-2" />
                        )}
                        Conferir no funil
                      </Button>
                    </span>
                  </TooltipTrigger>
                  <TooltipContent side="top" className="max-w-xs text-xs">
                    {crmPronto
                      ? "Traz do funil o que a equipe mudou (estagio do negocio e nome). Nao altera e-mail, telefone, cargo nem departamento - esses vem do enriquecimento."
                      : "Conferencia bloqueada. Sua conta precisa estar ligada a uma organizacao."}
                  </TooltipContent>
                </Tooltip>
              )}
            </div>
          </CardContent>
        </Card>
  );
}
