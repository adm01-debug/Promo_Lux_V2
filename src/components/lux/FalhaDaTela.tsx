import { AlertTriangle, LayoutDashboard } from "lucide-react";
import { Button } from "@/components/ui/button";

interface FalhaDaTelaProps {
  onVoltar: () => void;
}

/**
 * Fallback do boundary que envolve cada tela do Index (F32).
 *
 * O `ErrorBoundary` geral do `App.tsx` mostra a página inteira de erro e
 * recarrega tudo — o que joga fora também o menu. Quando o erro vem de UMA
 * tela (ex.: um dado inesperado numa lista), só ela precisa cair: aqui o
 * usuário segue navegando e a próxima tela tenta renderizar do zero.
 */
export function FalhaDaTela({ onVoltar }: FalhaDaTelaProps) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center gap-4 rounded-2xl border border-destructive/30 bg-destructive/5 px-6 py-16 text-center"
    >
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-destructive/20 bg-destructive/10">
        <AlertTriangle
          className="h-7 w-7 text-destructive"
          aria-hidden="true"
        />
      </div>
      <div className="space-y-1">
        <h2 className="text-lg font-semibold text-foreground">
          Esta tela não carregou
        </h2>
        <p className="max-w-sm text-sm text-muted-foreground">
          O erro foi registrado e o restante do sistema continua funcionando.
          Volte ao início ou escolha outra tela no menu.
        </p>
      </div>
      <Button variant="outline" className="gap-2" onClick={onVoltar}>
        <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
        Ir para o Dashboard
      </Button>
    </div>
  );
}
