import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, CheckCircle2, EyeOff, Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { traduzirErroTecnico } from "@/lib/mensagensDeErro";

/**
 * A-016 — "Visitante sem login" em números.
 *
 * Antes, quem chegava sem sessão tinha permissão de leitura em 83 tabelas de
 * produção (inclusive chaves de API, contas de e-mail, auditoria, papéis e
 * convites): segurava só a regra por linha. A migration tirou tudo; este cartão
 * é onde o dono confere que continua em zero — promessa de commit não vale.
 */
interface Exposicao {
  verificado_em: string;
  tabelas_legiveis: number;
  tabelas_legiveis_nomes: string[];
  tabelas_com_escrita: number;
  tabelas_com_escrita_nomes: string[];
  funcoes_publicas: string[];
}

export function ExposicaoDeVisitanteCard() {
  const { data, isLoading, error } = useQuery({
    queryKey: ["exposicao-de-visitante"],
    staleTime: 60_000,
    queryFn: async (): Promise<Exposicao> => {
      const { data, error } = await supabase.rpc("exposicao_de_visitante");
      if (error) throw error;
      return data as unknown as Exposicao;
    },
  });

  const semExposicao = !!data && data.tabelas_legiveis === 0 && data.tabelas_com_escrita === 0;

  return (
    <div className="glass rounded-lg p-6 space-y-4">
      <div className="flex gap-3">
        <div className="h-9 w-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
          <EyeOff className="h-4 w-4 text-primary" />
        </div>
        <div>
          <h3 className="font-semibold text-foreground">Visitante sem login</h3>
          <p className="text-xs text-muted-foreground mt-1 max-w-md">
            O que alguém sem sessão alcança no banco. O esperado é zero tabela: o que é público
            (pesquisa de satisfação e página de status) passa por função específica, não por tabela
            aberta.
          </p>
        </div>
      </div>

      {isLoading && (
        <p className="text-xs text-muted-foreground flex items-center gap-2">
          <Loader2 className="h-3.5 w-3.5 animate-spin" /> Consultando o banco…
        </p>
      )}

      {error && (
        <p className="text-xs text-muted-foreground">
          {(error as Error).message.includes("administrador da plataforma")
            ? "Só o administrador da plataforma vê este cartão. Peça ao dono da conta."
            : `Não foi possível consultar agora: ${traduzirErroTecnico((error as Error).message)}`}
        </p>
      )}

      {data && (
        <div className="space-y-3">
          <div className="flex items-center gap-3 flex-wrap">
            <Badge variant={semExposicao ? "default" : "destructive"} className="gap-1.5">
              {semExposicao ? <CheckCircle2 className="h-3 w-3" /> : <AlertTriangle className="h-3 w-3" />}
              {semExposicao ? "Nada aberto sem login" : "Há tabela aberta sem login"}
            </Badge>
            <span className="text-xs text-muted-foreground font-mono">
              {data.tabelas_legiveis} legível{data.tabelas_legiveis === 1 ? "" : "is"} · {data.tabelas_com_escrita} com escrita
            </span>
          </div>

          {data.tabelas_legiveis > 0 && (
            <div className="rounded-md border border-destructive/30 bg-destructive/5 p-3">
              <p className="text-[11px] font-medium text-destructive">Legíveis sem login</p>
              <p className="text-[10px] font-mono text-muted-foreground break-words mt-1">
                {data.tabelas_legiveis_nomes.join(", ")}
                {data.tabelas_legiveis > data.tabelas_legiveis_nomes.length && " …"}
              </p>
            </div>
          )}

          {data.tabelas_com_escrita > 0 && (
            <div className="rounded-md border border-destructive/30 bg-destructive/5 p-3">
              <p className="text-[11px] font-medium text-destructive">Graváveis sem login</p>
              <p className="text-[10px] font-mono text-muted-foreground break-words mt-1">
                {data.tabelas_com_escrita_nomes.join(", ")}
                {data.tabelas_com_escrita > data.tabelas_com_escrita_nomes.length && " …"}
              </p>
            </div>
          )}

          <div>
            <p className="text-[11px] font-medium text-foreground/80">
              Funções abertas de propósito ({data.funcoes_publicas.length})
            </p>
            <p className="text-[10px] font-mono text-muted-foreground break-words mt-1">
              {data.funcoes_publicas.length > 0 ? data.funcoes_publicas.join(", ") : "nenhuma"}
            </p>
          </div>

          <p className="text-[10px] text-muted-foreground">
            Medido em {new Date(data.verificado_em).toLocaleString("pt-BR")}
          </p>
        </div>
      )}
    </div>
  );
}
