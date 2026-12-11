import { useCallback, useMemo, useState } from "react";
import { CheckCircle2, ChevronDown, ChevronUp, Circle, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useChecklistPrimeirosPassos } from "@/hooks/useChecklistPrimeirosPassos";
import type { View } from "@/hooks/useNavigationHistory";

const CHAVE_DISPENSA = "lux-checklist-primeiros-passos-dispensado";

interface ChecklistPrimeirosPassosProps {
  onNavigate: (view: View) => void;
}

/**
 * Checklist de primeiros passos medido por contagem real na organização ativa.
 * Fica fora do fluxo da página (canto inferior direito) para não competir com o
 * conteúdo; recolhe para uma pílula e some sozinho quando todos os passos
 * estão feitos.
 */
export const ChecklistPrimeirosPassos = ({ onNavigate }: ChecklistPrimeirosPassosProps) => {
  const { data: passos, isLoading, isError } = useChecklistPrimeirosPassos();
  const [recolhido, setRecolhido] = useState(false);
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

  if (isLoading || isError || dispensado || completo || !passos || total === 0) return null;

  return (
    <div className="fixed bottom-20 right-3 z-40 w-[19rem] max-w-[calc(100vw-1.5rem)] md:bottom-6 md:right-6">
      {recolhido ? (
        <Button
          type="button"
          size="sm"
          variant="secondary"
          className="ml-auto flex h-9 items-center gap-2 rounded-full border border-border/60 shadow-lg"
          onClick={() => setRecolhido(false)}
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
                onClick={() => setRecolhido(true)}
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
