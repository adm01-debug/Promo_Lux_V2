import { useState } from "react";
import { Loader2, LogOut, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MFASetup } from "@/components/lux/settings/MFASetup";
import { useAuth } from "@/contexts/auth-context";

/**
 * Etapa 153 (achado G7-2): portão de cadastro de segundo fator para quem tem
 * papel de administrador, quando a política `require_admin_mfa` está ligada.
 *
 * H3: o mesmo portão serve a política por organização (`organizations.mfa_required`),
 * que alcança qualquer membro — a prop `origem` troca só o texto, o fluxo é o mesmo.
 *
 * Só aparece para quem não tem fator cadastrado — quem já tem continua entrando
 * pelo fluxo normal (`mfaRequired` → código do autenticador), e nenhum usuário é
 * interrompido no meio do trabalho: a verificação acontece ao estabelecer a
 * sessão.
 *
 * Caminho de recuperação, exigido pelo plano antes de ligar a obrigatoriedade:
 * o administrador desliga a política (banco ou painel de segurança) e o acesso
 * volta na próxima carga. Daqui, "Sair" sempre funciona.
 */
export function MfaEnrollmentGate({
  origem = "admin",
  onRecheck,
}: {
  origem?: "admin" | "org";
  onRecheck?: () => Promise<unknown> | unknown;
} = {}) {
  const { refreshMfaEnrollment, signOut } = useAuth();
  const [checking, setChecking] = useState(false);

  const recheck = async () => {
    setChecking(true);
    try {
      await refreshMfaEnrollment();
      await onRecheck?.();
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="w-full max-w-md space-y-5 rounded-2xl border border-border/40 bg-card p-6 shadow-xl">
        <div className="space-y-2">
          <h1 className="flex items-center gap-2 text-lg font-semibold text-foreground">
            <ShieldAlert className="h-5 w-5 text-primary" aria-hidden="true" />
            Cadastre o segundo fator
          </h1>
          <p className="text-sm text-muted-foreground">
            {origem === "org"
              ? "A organização à qual você pertence exige autenticação em duas etapas para todos os membros. Cadastre um aplicativo autenticador para continuar."
              : "Sua conta tem papel de administrador. A política de segurança da organização exige autenticação em duas etapas antes de liberar o sistema. Cadastre um aplicativo autenticador para continuar."}
          </p>
        </div>

        <MFASetup />

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <Button size="sm" className="gap-2" onClick={recheck} disabled={checking}>
            {checking ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : null}
            Já cadastrei, continuar
          </Button>
          <Button variant="outline" size="sm" className="gap-2" onClick={() => signOut()}>
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Sair
          </Button>
        </div>

        <p className="text-xs text-muted-foreground">
          Perdeu o aparelho com o autenticador?{" "}
          {origem === "org"
            ? "Fale com o administrador da sua organização: ele pode desligar a exigência enquanto você recupera o acesso."
            : "Fale com o dono da plataforma: a exigência pode ser desligada no banco para devolver o seu acesso."}
        </p>
      </div>
    </div>
  );
}
