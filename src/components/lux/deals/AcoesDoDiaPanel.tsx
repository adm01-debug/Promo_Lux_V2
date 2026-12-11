import { useState } from "react";
import { ChevronDown, ChevronRight, Sparkles } from "lucide-react";
import { NextBestActionPanel } from "@/components/lux/settings/NextBestActionPanel";
import { useNextBestActions } from "@/hooks/useNextBestActions";

/**
 * Fila de proximas melhores acoes dentro do Pipeline. O painel existia apenas
 * dentro de Configuracoes (aba administrativa), entao quem trabalha o deal
 * nunca via a sugestao. A contagem vem do mesmo cache do painel: abrir nao
 * dispara outra consulta.
 */
export function AcoesDoDiaPanel() {
  const [aberto, setAberto] = useState(false);
  const { data, isLoading } = useNextBestActions(false);
  const total = data?.length ?? 0;

  return (
    <div className="mb-4 rounded-lg border border-border/60 bg-card/60">
      <button
        type="button"
        onClick={() => setAberto((v) => !v)}
        className="flex w-full items-center gap-2 px-3 py-2 text-left"
        aria-expanded={aberto}
      >
        {aberto ? (
          <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" aria-hidden />
        ) : (
          <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" aria-hidden />
        )}
        <Sparkles className="h-3.5 w-3.5 text-primary" aria-hidden />
        <span className="text-xs font-medium">Próximas melhores ações</span>
        <span className="text-xs text-muted-foreground">
          {isLoading
            ? "calculando..."
            : total === 0
              ? "nada pendente agora"
              : `${total} ${total === 1 ? "sugestão" : "sugestões"}`}
        </span>
      </button>

      {aberto && (
        <div className="border-t border-border/60 p-3">
          <NextBestActionPanel />
        </div>
      )}
    </div>
  );
}
