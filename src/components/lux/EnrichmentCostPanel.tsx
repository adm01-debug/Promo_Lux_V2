import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Coins, Save } from "lucide-react";
import { toast } from "@/lib/aviso";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { DataError } from "@/components/lux/DataError";
import { useActiveOrganization } from "@/contexts/active-org-context";
import { usePermissions } from "@/hooks/usePermissions";
import { traduzirErroTecnico } from "@/lib/mensagensDeErro";
import {
  buscarPrecosDeProvider,
  buscarResumoDeCusto,
  custoPorAcerto,
  formatarUsd,
  rotuloDoProvider,
  salvarPrecoDeProvider,
  taxaDeAcerto,
  totalEstimado,
  type CapacidadeDeCusto,
} from "@/lib/api/enrichmentCost";

const PERIODOS = [
  { valor: 7, rotulo: "7 dias" },
  { valor: 30, rotulo: "30 dias" },
  { valor: 90, rotulo: "90 dias" },
];

export const EnrichmentCostPanel = () => {
  const [dias, setDias] = useState(30);
  const { activeOrgId } = useActiveOrganization();
  const { isAdmin } = usePermissions();
  const queryClient = useQueryClient();

  const { data: resumos, isLoading, error, refetch } = useQuery({
    queryKey: ["enrichment-cost", dias],
    queryFn: () => buscarResumoDeCusto(dias),
    staleTime: 60_000,
  });

  const { data: precos } = useQuery({
    queryKey: ["enrichment-pricing"],
    queryFn: buscarPrecosDeProvider,
    staleTime: 60_000,
  });

  const salvar = useMutation({
    mutationFn: (preco: { provider: string; capability: CapacidadeDeCusto; unit_cost_usd: number }) => {
      if (!activeOrgId) throw new Error("Selecione uma organização para cadastrar o preço.");
      return salvarPrecoDeProvider(activeOrgId, preco);
    },
    onSuccess: () => {
      toast.success("Preço salvo");
      void queryClient.invalidateQueries({ queryKey: ["enrichment-pricing"] });
      void queryClient.invalidateQueries({ queryKey: ["enrichment-cost"] });
    },
    onError: (e: Error) => toast.error(`Não foi possível salvar o preço: ${e.message}`),
  });

  const total = totalEstimado(resumos ?? []);
  const providersComCusto = new Set((resumos ?? []).map((r) => r.provider));
  // Providers que ja rodaram mas nao tem preco cadastrado ficam explicitos:
  // sem isso o custo aparece como zero e parece economico.
  const semPreco = [...providersComCusto].filter(
    (p) => !(precos ?? []).some((preco) => preco.provider === p),
  );

  if (error) {
    return (
      <div className="glass rounded-lg p-5">
        <DataError
          message={`Não foi possível carregar o custo de enriquecimento: ${traduzirErroTecnico((error as Error).message)}`}
          onRetry={() => refetch()}
        />
      </div>
    );
  }

  return (
    <div className="glass rounded-lg overflow-hidden">
      <div className="p-5 border-b border-border/50 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="font-semibold text-foreground text-sm flex items-center gap-2">
            <Coins className="h-4 w-4 text-primary" />
            Custo de enriquecimento
          </h3>
          <p className="text-xs text-muted-foreground">
            Waterfall por provider · estimado {formatarUsd(total)} no período
          </p>
        </div>
        <Select value={String(dias)} onValueChange={(v) => setDias(Number(v))}>
          <SelectTrigger className="w-28 h-8 text-xs" aria-label="Período do custo de enriquecimento">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {PERIODOS.map((p) => (
              <SelectItem key={p.valor} value={String(p.valor)}>{p.rotulo}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="p-5 space-y-4">
        {isLoading ? (
          <div className="space-y-2">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        ) : (resumos ?? []).length === 0 ? (
          <p className="text-xs text-muted-foreground">
            Nenhuma tentativa de enriquecimento registrada no período.
          </p>
        ) : (
          <div className="divide-y divide-border/50">
            {(resumos ?? []).map((r) => {
              const porAcerto = custoPorAcerto(r);
              return (
                <div
                  key={`${r.provider}-${r.capability}`}
                  className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-foreground truncate">
                      {rotuloDoProvider(r.provider)}
                      <span className="ml-2 text-[10px] uppercase tracking-wide text-muted-foreground">
                        {r.capability === "email" ? "e-mail" : "telefone"}
                      </span>
                    </p>
                    <p className="text-muted-foreground">
                      {r.runs} tentativas · {taxaDeAcerto(r)}% de acerto · {r.errors} erro(s)
                      {r.avg_latency_ms != null ? ` · ${r.avg_latency_ms} ms` : ""}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-mono font-semibold text-foreground">{formatarUsd(r.cost_estimated)}</p>
                    <p className="text-muted-foreground">
                      {porAcerto != null ? `${formatarUsd(porAcerto)} por acerto` : "sem acerto no período"}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {semPreco.length > 0 && (
          <p className="text-[11px] text-warning bg-warning/10 rounded px-2.5 py-1.5">
            Sem preço cadastrado para: {semPreco.map(rotuloDoProvider).join(", ")} — o custo desses
            providers aparece como zero até o cadastro.
          </p>
        )}

        {isAdmin && (
          <div className="pt-3 border-t border-border/50 space-y-2">
            <p className="text-[11px] font-medium text-muted-foreground uppercase tracking-wide">
              Preço por chamada
            </p>
            {(precos ?? []).length === 0 && (
              <p className="text-xs text-muted-foreground">
                Nenhum preço cadastrado. Escolha o provider e informe o custo em dólar por chamada.
              </p>
            )}
            <div className="grid gap-2 sm:grid-cols-2">
              {(precos ?? []).map((preco) => (
                <EditorDePreco
                  key={`${preco.provider}-${preco.capability}`}
                  provider={preco.provider}
                  capability={preco.capability}
                  valorInicial={preco.unit_cost_usd}
                  onSalvar={(usd) =>
                    salvar.mutate({
                      provider: preco.provider,
                      capability: preco.capability,
                      unit_cost_usd: usd,
                    })
                  }
                  salvando={salvar.isPending}
                />
              ))}
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {["leadcontact", "lusha"]
                .filter((p) => !(precos ?? []).some((preco) => preco.provider === p))
                .map((provider) => (
                  <EditorDePreco
                    key={`novo-${provider}`}
                    provider={provider}
                    capability="both"
                    valorInicial={0}
                    onSalvar={(usd) => salvar.mutate({ provider, capability: "both", unit_cost_usd: usd })}
                    salvando={salvar.isPending}
                  />
                ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

interface EditorDePrecoProps {
  provider: string;
  capability: CapacidadeDeCusto;
  valorInicial: number;
  salvando: boolean;
  onSalvar: (usd: number) => void;
}

const EditorDePreco = ({ provider, capability, valorInicial, salvando, onSalvar }: EditorDePrecoProps) => {
  const [valor, setValor] = useState(String(valorInicial));
  const numero = Number(valor.replace(",", "."));
  const invalido = !Number.isFinite(numero) || numero < 0;

  return (
    <div className="flex items-center gap-2">
      <div className="min-w-0 flex-1">
        <p className="text-xs font-medium text-foreground truncate">
          {rotuloDoProvider(provider)}
          <span className="ml-1.5 text-[10px] text-muted-foreground">
            {capability === "both" ? "geral" : capability === "email" ? "e-mail" : "telefone"}
          </span>
        </p>
      </div>
      <Input
        aria-label={`Custo por chamada de ${rotuloDoProvider(provider)}`}
        className="h-8 w-24 text-xs font-mono"
        inputMode="decimal"
        value={valor}
        onChange={(e) => setValor(e.target.value)}
      />
      <Button
        type="button"
        size="icon"
        variant="outline"
        className="h-8 w-8"
        disabled={invalido || salvando}
        onClick={() => onSalvar(numero)}
        aria-label={`Salvar custo de ${rotuloDoProvider(provider)}`}
      >
        <Save className="h-3.5 w-3.5" />
      </Button>
    </div>
  );
};