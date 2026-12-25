import { useLocation, useNavigate } from "react-router-dom";
import { Eye, LogIn, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useDemo } from "@/contexts/demo-context";
import { precisaDeAvisoDemo } from "@/lib/demoRotas";

/**
 * Aviso flutuante de demonstração nas páginas de rota própria. Não substitui o
 * conteúdo (as suítes E2E navegam para essas telas dentro da demonstração), só
 * explica o estado vazio e oferece a saída.
 */
export const DemoRouteBanner = () => {
  const { isDemoMode, exitDemo } = useDemo();
  const { pathname } = useLocation();
  const navigate = useNavigate();

  if (!precisaDeAvisoDemo(pathname, isDemoMode)) return null;

  return (
    <div
      className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 w-[min(92vw,34rem)] glass rounded-xl border border-primary/30 bg-card/95 shadow-xl p-3 flex items-start gap-3"
      role="status"
      aria-live="polite"
    >
      <div className="h-8 w-8 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center flex-shrink-0">
        <Eye className="h-4 w-4 text-primary" aria-hidden="true" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-xs font-semibold text-foreground">
          Você está na demonstração
        </p>
        <p className="text-[11px] text-muted-foreground mt-0.5">
          Esta tela usa os dados da sua conta e por isso aparece sem conteúdo
          aqui. Crie uma conta para usá-la.
        </p>
        <div className="flex flex-wrap gap-2 mt-2">
          <Button
            size="sm"
            className="h-7 text-xs gap-1"
            onClick={() => navigate("/login")}
          >
            <LogIn className="h-3 w-3" aria-hidden="true" />
            Criar conta
          </Button>
          <Button
            size="sm"
            variant="ghost"
            className="h-7 text-xs gap-1"
            onClick={() => {
              exitDemo();
              navigate("/login");
            }}
          >
            <LogOut className="h-3 w-3" aria-hidden="true" />
            Sair da demonstração
          </Button>
        </div>
      </div>
    </div>
  );
};
