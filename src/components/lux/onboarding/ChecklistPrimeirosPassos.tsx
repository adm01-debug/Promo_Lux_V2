import { useCallback, useMemo, useState, useSyncExternalStore } from "react";
import { CheckCircle2, ChevronDown, ChevronUp, Circle, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useChecklistPrimeirosPassos } from "@/hooks/useChecklistPrimeirosPassos";
import type { View } from "@/hooks/useNavigationHistory";
import { cn } from "@/lib/utils";

const CHAVE_DISPENSA = "lux-checklist-primeiros-passos-dispensado";
const CHAVE_RECOLHIDO = "lux-checklist-primeiros-passos-recolhido";
// Mesmo limite em que a barra inferior aparece (lg).
const TELA_ESTREITA = "(max-width: 1023px)";

const assinarLargura = (avisar: () => void) => {
  const mql = window.matchMedia(TELA_ESTREITA);
  mql.addEventListener("change", avisar);
  return () => mql.removeEventListener("change", avisar);
};
const lerTelaEstreita = () => window.matchMedia(TELA_ESTREITA).matches;

interface ChecklistPrimeirosPassosProps {
  onNavigate: (view: View) => void;
  viewAtiva?: View;
}

/**
 * Checklist de primeiros passos medido por contagem real na organização ativa.
 * Fica fora do fluxo da página (canto inferior direito) para não competir com o
 * conteúdo; recolhe para uma pílula e some sozinho quando todos os passos
 * estão feitos. Em tela estreita e no Agente IA começa recolhido, para não
 * cobrir o campo de mensagem.
 */
export const ChecklistPrimeirosPassos = ({ onNavigate, viewAtiva }: ChecklistPrimeirosPassosProps) => {
  const { data: passos, isLoading, isError } = useChecklistPrimeirosPassos();
  const telaEstreita = useSyncExternalStore(assinarLargura, lerTelaEstreita, () => false);
  const noAgente = viewAtiva === "ai-agent";
  const [escolheuRecolher, setEscolheuRecolher] = useState(
    () => typeof window !== "undefined" && localStorage.getItem(CHAVE_RECOLHIDO) === "true",
  );
  // Abrir a pílula vale só para a tela atual: ao trocar de tela volta ao padrão.
  const [abertoPeloUsuario, setAbertoPeloUsuario] = useState(false);
  const [telaAnterior, setTelaAnterior] = useState(viewAtiva);
  if (telaAnterior !== viewAtiva) {
    setTelaAnterior(viewAtiva);
    setAbertoPeloUsuario(false);
  }
  const recolhido = !abertoPeloUsuario && (escolheuRecolher || telaEstreita || noAgente);
  const [dispensado, setDispensado] = useState(
    () => typeof window !== "undefined" && localStorage.getItem(CHAVE_DISPENSA) === "true",
  );

  const total = passos?.length ?? 0;
  const concluidos = useMemo(() => passos?.filter((p) => p.feito).length ?? 0, [passos]);
  const completo = total > 0 && concluidos === total;
  const percentual = total > 0 ? Math.round((concluidos / total) * 100) : 0;

  const dispensar = useCallback(() => {
    localStorage.setItem(CHAVE_DISPENSA, "true");
    setDispensado(true);
  }, []);

  const recolher = () => {
    localStorage.setItem(CHAVE_RECOLHIDO, "true");
    setEscolheuRecolher(true);
    setAbertoPeloUsuario(false);
  };

  const expandir = () => {
    localStorage.removeItem(CHAVE_RECOLHIDO);
    setEscolheuRecolher(false);
    setAbertoPeloUsuario(true);
  };

  if (isLoading || isError || dispensado || completo || !passos || total === 0) return null;

  return (
    <div
      className={cn(
        "fixed right-3 z-40 max-w-[calc(100vw-1.5rem)] md:right-6",
        // No Agente IA fica acima da linha do campo de mensagem.
        noAgente ? "bottom-40" : "bottom-20 lg:bottom-6",
        !recolhido && "w-[19rem]",
      )}
    >
      {recolhido ? (
        <Button
          type="button"
          size="sm"
          variant="secondary"
          className="flex h-9 items-center gap-2 rounded-full border border-border/60 shadow-lg"
          onClick={expandir}
        >
          <CheckCircle2 className="h-4 w-4 text-primary" />
          <span className="text-xs">
            Primeiros passos {concluidos}/{total}
          </span>
          <ChevronUp className="h-3.5 w-3.5" />
        </Button>
      ) : (
        <div className="rounded-xl border border-border/60 bg-card/95 p-3 shadow-xl backdrop-blur">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-sm font-semibold leading-tight">Primeiros passos</p>
              <p className="text-[11px] text-muted-foreground">
                {concluidos} de {total} concluídos
              </p>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={recolher}
                className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                aria-label="Recolher checklist"
              >
                <ChevronDown className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={dispensar}
                className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                aria-label="Não mostrar o checklist"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${percentual}%` }} />
          </div>

          <ul className="mt-2 space-y-1">
            {passos.map((passo) => (
              <li key={passo.chave}>
                <button
                  type="button"
                  onClick={() => onNavigate(passo.view)}
                  className="flex w-full items-start gap-2 rounded-lg px-1.5 py-1.5 text-left transition-colors hover:bg-muted/60"
                >
                  {passo.feito ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  ) : (
                    <Circle className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                  )}
                  <span className="min-w-0">
                    <span
                      className={
                        passo.feito
                          ? "block text-xs font-medium text-muted-foreground line-through"
                          : "block text-xs font-medium"
                      }
                    >
                      {passo.titulo}
                    </span>
                    {!passo.feito && (
                      <span className="block text-[11px] leading-snug text-muted-foreground">
                        {passo.descricao}
                      </span>
                    )}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};
