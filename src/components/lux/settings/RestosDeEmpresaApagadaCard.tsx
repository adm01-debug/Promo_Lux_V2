import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, CheckCircle2, Eraser, Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { toast } from "@/lib/aviso";
import { supabase } from "@/integrations/supabase/client";
import { useConfirmarAcao } from "@/hooks/useConfirmarAcao";

/**
 * A-030 — "Restos de empresa apagada" em números.
 *
 * Quando uma empresa é apagada, 35 chaves estrangeiras marcadas NOT VALID
 * deixam para trás registros apontando para ela (contatos Lusha, fila de
 * raspagem, estágios de negócio, auditoria). É risco de LGPD e distorce
 * relatório. Este cartão mostra quanto sobrou e limpa sob confirmação: em
 * `audit_logs` a trilha fica e só o ponteiro quebrado vira nulo.
 */
interface RestoDeTabela {
  tabela: string;
  coluna: string;
  restos: number;
  chave_validada: boolean;
  constraint: string;
}

interface Restos {
  verificado_em: string;
  restos_totais: number;
  tabelas_com_resto: number;
  chaves_nao_validadas: number;
  detalhe: RestoDeTabela[];
}

interface ResultadoDaLimpeza {
  confirmado: boolean;
  registros_afetados?: number;
  chaves_validadas?: number;
}

function mensagemDeErro(error: Error): string {
  return error.message.includes("administrador da plataforma")
    ? "Só o administrador da plataforma vê este cartão. Peça ao dono da conta."
    : `Não foi possível consultar agora: ${error.message}`;
}

export function RestosDeEmpresaApagadaCard() {
  const confirmarAcao = useConfirmarAcao();
  const queryClient = useQueryClient();
  const { data, isLoading, error } = useQuery({
    queryKey: ["restos-de-empresa-apagada"],
    staleTime: 60_000,
    queryFn: async (): Promise<Restos> => {
      const { data, error } = await supabase.rpc("restos_de_empresa_apagada");
      if (error) throw error;
      return data as unknown as Restos;
    },
  });

  const limpar = useMutation({
    mutationFn: async (): Promise<ResultadoDaLimpeza> => {
      const { data, error } = await supabase.rpc("limpar_restos_de_empresa_apagada", {
        _confirmar: true,
      });
      if (error) throw error;
      return data as unknown as ResultadoDaLimpeza;
    },
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["restos-de-empresa-apagada"] });
      toast.success(
        `${res.registros_afetados ?? 0} registro(s) tratado(s)`,
        { description: `${res.chaves_validadas ?? 0} vínculo(s) passaram a valer também para o passado.` },
      );
    },
    onError: (err: Error) => {
      toast.error("Não foi possível limpar", { description: mensagemDeErro(err) });
    },
  });

  const semRestos = !!data && data.restos_totais === 0;
  const tabelasComResto = (data?.detalhe ?? []).filter((d) => d.restos > 0);

  return (
    <div className="glass rounded-lg p-6 space-y-4">
      <div className="flex gap-3">
        <div className="h-9 w-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
          <Eraser className="h-4 w-4 text-primary" />
        </div>
        <div>
          <h3 className="font-semibold text-foreground">Restos de empresa apagada</h3>
          <p className="text-xs text-muted-foreground mt-1 max-w-md">
            Registros que ainda apontam para uma empresa que não existe mais. A limpeza apaga esses
            restos e mantém a trilha de auditoria — nela só o vínculo quebrado é desfeito.
          </p>
        </div>
      </div>

      {isLoading && (
        <p className="text-xs text-muted-foreground flex items-center gap-2">
          <Loader2 className="h-3.5 w-3.5 animate-spin" /> Consultando o banco…
        </p>
      )}

      {error && <p className="text-xs text-muted-foreground">{mensagemDeErro(error as Error)}</p>}

      {data && (
        <div className="space-y-3">
          <div className="flex items-center gap-3 flex-wrap">
            <Badge variant={semRestos ? "default" : "destructive"} className="gap-1.5">
              {semRestos ? <CheckCircle2 className="h-3 w-3" /> : <AlertTriangle className="h-3 w-3" />}
              {semRestos ? "Nenhum resto" : `${data.restos_totais} resto(s)`}
            </Badge>
            <span className="text-xs text-muted-foreground font-mono">
              {data.tabelas_com_resto} tabela(s) · {data.chaves_nao_validadas} vínculo(s) sem checagem do passado
            </span>
          </div>

          {tabelasComResto.length > 0 && (
            <div className="rounded-md border border-destructive/30 bg-destructive/5 p-3 space-y-1">
              <p className="text-[11px] font-medium text-destructive">Onde estão</p>
              {tabelasComResto.map((d) => (
                <p key={d.tabela} className="text-[10px] font-mono text-muted-foreground">
                  {d.tabela}: {d.restos}
                </p>
              ))}
            </div>
          )}

          <div className="flex items-center gap-3 flex-wrap">
            <Button
              size="sm"
              variant="destructive"
              className="gap-2"
              disabled={semRestos || limpar.isPending}
              onClick={() => void confirmarAcao(
                {
                  titulo: "Limpar os restos agora?",
                  descricao: `Os ${data?.restos_totais ?? 0} registros órfãos apontando para empresas apagadas somem, sem volta.`,
                  rotulo: "Limpar restos",
                },
                () => limpar.mutate(),
              )}
            >
              {limpar.isPending ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <Eraser className="h-3 w-3" />
              )}
              Limpar restos
            </Button>
            {!semRestos && (
              <span className="text-[10px] text-muted-foreground">
                Apaga os registros órfãos. Não tem volta.
              </span>
            )}
          </div>

          <p className="text-[10px] text-muted-foreground">
            Medido em {new Date(data.verificado_em).toLocaleString("pt-BR")}
          </p>
        </div>
      )}
    </div>
  );
}
