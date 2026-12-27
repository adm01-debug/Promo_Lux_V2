import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Building2, Loader2, RefreshCw } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface Props {
  crmCompanyId: string;
  onCrmCompanyIdChange: (valor: string) => void;
  enrichedCount: number;
  onPushAll: () => void;
  isPushing: boolean;
  contactCount: number;
  onPull: () => void;
  isPulling: boolean;
  crmPronto: boolean;
}

/**
 * Parte 2 da tela do Oráculo: para onde os decisores vão (funil do LUX) e os
 * dois botões que conversam com o funil. Separada da busca em A-111 (E111).
 */
export function OraclePushCard({
  crmCompanyId,
  onCrmCompanyIdChange,
  enrichedCount,
  onPushAll,
  isPushing,
  contactCount,
  onPull,
  isPulling,
  crmPronto,
}: Props) {
  return (
    <div className="space-y-4 rounded-lg border border-dashed p-3">
      <Label className="flex items-center gap-2 text-xs text-muted-foreground">
        <Building2 className="h-3.5 w-3.5" />
        Destino: funil de negócios do LUX (a empresa é opcional)
      </Label>
      <div className="space-y-1">
        <Label htmlFor="crm-company" className="text-xs">
          Empresa já cadastrada (opcional)
        </Label>
        <Input
          id="crm-company"
          placeholder="Deixe vazio para usar o domínio do e-mail do decisor"
          value={crmCompanyId}
          onChange={(e) => onCrmCompanyIdChange(e.target.value)}
        />
        <p className="text-[11px] text-muted-foreground">
          Os decisores entram como contatos e abrem um negócio na primeira etapa do funil.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {enrichedCount > 0 && (
          <Tooltip>
            <TooltipTrigger asChild>
              <span tabIndex={crmPronto ? -1 : 0}>
                <Button
                  variant="default"
                  onClick={onPushAll}
                  disabled={isPushing || !crmPronto}
                  aria-busy={isPushing}
                >
                  {isPushing ? (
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
                ? "Cria os contatos enriquecidos desta busca e abre um negócio para cada um (limite de 50 por lote)."
                : "Envio bloqueado. Sua conta precisa estar ligada a uma organização."}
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
                  disabled={isPulling || !crmPronto}
                  aria-busy={isPulling}
                >
                  {isPulling ? (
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
    </div>
  );
}