import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import {
  barrasDoRelatorio,
  kpisDoResumo,
  lerParametrosBI,
  mensagemDeErroBI,
  TITULOS_BI,
  type RespostaBI,
} from "@/lib/bi-embed";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertCircle } from "lucide-react";

/**
 * Rota publica `/embed/bi?t=<token>&r=<relatorio>` — o painel que o cliente
 * cola no site dele por iframe.
 *
 * Fica FORA do layout autenticado de proposito: quem abre e o visitante do site
 * do cliente, sem conta no LUX. A credencial e o token da query, e a unica coisa
 * que a tela sabe fazer e chamar a edge `bi-embed` (leitura agregada da
 * organizacao dona do token).
 */
export default function EmbedBI() {
  const params = useMemo(() => lerParametrosBI(window.location.search), []);
  const [carregando, setCarregando] = useState(Boolean(params.token));
  const [resposta, setResposta] = useState<RespostaBI | null>(null);
  const [status, setStatus] = useState<number | null>(null);

  useEffect(() => {
    if (!params.token) return;
    let ativo = true;
    (async () => {
      const { data, error } = await supabase.functions.invoke("bi-embed", {
        body: { token: params.token, relatorio: params.relatorio },
      });
      if (!ativo) return;
      if (error) {
        // FunctionsHttpError carrega a resposta crua; sem ela ainda da para
        // dizer "link invalido" pelo status, que e o caso mais comum.
        const contexto = (error as { context?: Response }).context;
        let corpo: RespostaBI | null = null;
        let codigo: number | null = null;
        if (contexto) {
          codigo = contexto.status;
          corpo = (await contexto
            .json()
            .catch(() => null)) as RespostaBI | null;
        }
        setStatus(codigo);
        setResposta(corpo);
        setCarregando(false);
        return;
      }
      setStatus(200);
      setResposta((data ?? null) as RespostaBI | null);
      setCarregando(false);
    })();
    return () => {
      ativo = false;
    };
  }, [params.token, params.relatorio]);

  const relatorio = params.relatorio;
  const dados = resposta?.dados ?? null;
  const kpis = relatorio === "summary" ? kpisDoResumo(dados) : [];
  const barras = barrasDoRelatorio(relatorio, dados);
  const maximo = barras.reduce(
    (maior, barra) => Math.max(maior, barra.valor),
    0,
  );

  if (!params.token) {
    return (
      <Moldura>
        <Aviso texto="Link incompleto: falta o token do painel. Peca um link novo ao time Promo." />
      </Moldura>
    );
  }

  if (carregando) {
    return (
      <Moldura>
        <div className="space-y-3">
          <Skeleton className="h-6 w-48" />
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-20 w-full" />
            ))}
          </div>
          <Skeleton className="h-64 w-full" />
        </div>
      </Moldura>
    );
  }

  if (status !== 200) {
    return (
      <Moldura>
        <Aviso texto={mensagemDeErroBI(status, resposta)} />
      </Moldura>
    );
  }

  const semDados = kpis.length === 0 && barras.length === 0;

  return (
    <Moldura>
      <header className="mb-5 space-y-1">
        <h1 className="text-xl font-semibold text-foreground">
          {TITULOS_BI[relatorio]}
        </h1>
        <p className="text-xs text-muted-foreground">
          Atualizado em {new Date().toLocaleString("pt-BR")}
        </p>
      </header>

      {semDados ? (
        <Aviso texto="Ainda nao ha dados para este painel." />
      ) : (
        <div className="space-y-5">
          {kpis.length > 0 && (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {kpis.map((kpi) => (
                <Card key={kpi.rotulo}>
                  <CardHeader className="pb-1">
                    <CardTitle className="text-xs font-medium text-muted-foreground">
                      {kpi.rotulo}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-2xl font-semibold text-foreground">
                      {kpi.valor}
                    </p>
                    {kpi.detalhe && (
                      <p className="text-xs text-muted-foreground">
                        {kpi.detalhe}
                      </p>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {barras.length > 0 && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">
                  {TITULOS_BI[relatorio]}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {barras.map((barra) => (
                  <div key={barra.rotulo} className="space-y-1">
                    <div className="flex items-baseline justify-between gap-3 text-xs">
                      <span className="truncate text-foreground">
                        {barra.rotulo}
                      </span>
                      <span className="shrink-0 tabular-nums text-muted-foreground">
                        {barra.valor.toLocaleString("pt-BR")}
                        {barra.detalhe ? ` · ${barra.detalhe}` : ""}
                      </span>
                    </div>
                    <div
                      className="h-1.5 w-full rounded-full bg-muted"
                      role="presentation"
                    >
                      <div
                        className="h-1.5 rounded-full bg-primary"
                        style={{
                          width: `${maximo > 0 ? Math.max(2, (barra.valor / maximo) * 100) : 2}%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </Moldura>
  );
}

function Moldura({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background px-4 py-6">
      <div className="mx-auto max-w-5xl space-y-4">
        {children}
        <footer className="pt-2 text-center text-[11px] text-muted-foreground">
          Painel somente leitura · Promo LUX
        </footer>
      </div>
    </div>
  );
}

function Aviso({ texto }: { texto: string }) {
  return (
    <div className="flex items-start gap-2 rounded-lg border border-border bg-card p-4 text-sm text-muted-foreground">
      <AlertCircle
        className="mt-0.5 h-4 w-4 shrink-0 text-warning"
        aria-hidden
      />
      <p>{texto}</p>
    </div>
  );
}
