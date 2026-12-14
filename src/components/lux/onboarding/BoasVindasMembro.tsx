import { useEffect, useState } from "react";
import { Building2, ListChecks, Users, ArrowRight } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/auth-context";
import { useActiveOrganization } from "@/contexts/active-org-context";
import type { View } from "@/hooks/useNavigationHistory";
import type { AppRole } from "@/hooks/useOrganizations";

/**
 * Chave que `AcceptInvite` grava ao aceitar o convite. O guia consome e apaga
 * a marca, para nunca reabrir em outro login.
 */
export const ABRIR_ONBOARDING_KEY = "lux:pos-aceite";

const ROTULO_PAPEL: Record<AppRole, string> = {
  admin: "administrador",
  manager: "gestor",
  sdr: "operador",
  viewer: "leitor",
};

function chaveDispensa(userId: string, orgId: string) {
  return `lux:boas-vindas-membro:${userId}:${orgId}`;
}

/**
 * Decide se o guia deve aparecer agora. Puro (só leitura de storage) para
 * poder ser avaliado no render — estado derivado, sem cascata de renders.
 */
function deveAbrir(userId: string | undefined, orgId: string | null): boolean {
  if (typeof window === "undefined" || !userId || !orgId) return false;
  if (localStorage.getItem(ABRIR_ONBOARDING_KEY) !== "true") return false;
  return localStorage.getItem(chaveDispensa(userId, orgId)) !== "true";
}

interface BoasVindasMembroProps {
  onNavigate: (view: View) => void;
}

/**
 * Guia de primeiros passos exibido uma única vez para quem acabou de aceitar
 * um convite de organização (R1.3). Complementa o `ChecklistPrimeirosPassos`,
 * que fica permanente no dashboard: aqui o membro entende onde caiu, qual é o
 * seu papel e por onde começar.
 *
 * Dispensa por usuário + organização em localStorage — sem DDL, e um segundo
 * convite para outro workspace ainda mostra o guia.
 */
export function BoasVindasMembro({ onNavigate }: BoasVindasMembroProps) {
  const { user } = useAuth();
  const { activeOrg, activeOrgId } = useActiveOrganization();
  const [fechado, setFechado] = useState(false);

  // Marca órfã: convite aceito por quem já dispensou o guia para esta
  // organização. Só efeito externo (storage), sem tocar em estado.
  useEffect(() => {
    if (typeof window === "undefined" || !user || !activeOrgId) return;
    if (localStorage.getItem(ABRIR_ONBOARDING_KEY) !== "true") return;
    if (localStorage.getItem(chaveDispensa(user.id, activeOrgId)) !== "true") return;
    localStorage.removeItem(ABRIR_ONBOARDING_KEY);
  }, [user, activeOrgId]);

  const aberto = !fechado && deveAbrir(user?.id, activeOrgId);

  const concluir = (destino?: View) => {
    setFechado(true);
    if (typeof window !== "undefined" && user && activeOrgId) {
      localStorage.removeItem(ABRIR_ONBOARDING_KEY);
      localStorage.setItem(chaveDispensa(user.id, activeOrgId), "true");
    }
    if (destino) onNavigate(destino);
  };

  if (!user || !activeOrgId) return null;

  const nomeOrg = activeOrg?.organizations?.name ?? "este workspace";
  const papel = activeOrg?.role ?? "viewer";
  const ehAdmin = papel === "admin";

  return (
    <Dialog open={aberto} onOpenChange={(v) => !v && concluir()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <div className="h-12 w-12 rounded-2xl bg-primary/10 flex items-center justify-center mb-2">
            <Building2 className="h-6 w-6 text-primary" />
          </div>
          <DialogTitle>Bem-vindo à {nomeOrg}</DialogTitle>
          <DialogDescription>
            Você entrou como <strong className="text-foreground">{ROTULO_PAPEL[papel]}</strong>. Três coisas
            para começar bem:
          </DialogDescription>
        </DialogHeader>

        <ul className="space-y-3 my-2">
          <li className="flex gap-3">
            <ListChecks className="h-5 w-5 text-primary shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-foreground">Os dados já estão aqui</p>
              <p className="text-xs text-muted-foreground">
                Empresas, negócios e campanhas desta organização já aparecem para você — nada para importar
                antes de olhar.
              </p>
            </div>
          </li>
          <li className="flex gap-3">
            <ArrowRight className="h-5 w-5 text-primary shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-foreground">Siga o checklist do dashboard</p>
              <p className="text-xs text-muted-foreground">
                Ele mostra o que ainda falta configurar e desaparece sozinho quando tudo estiver feito.
              </p>
            </div>
          </li>
          <li className="flex gap-3">
            <Users className="h-5 w-5 text-primary shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-foreground">
                {ehAdmin ? "Convide seu time" : "Quem convida mais gente é o administrador"}
              </p>
              <p className="text-xs text-muted-foreground">
                {ehAdmin
                  ? "Como administrador você pode convidar pessoas em Organização — o convite chega por e-mail ou link."
                  : "Se precisar de mais alguém no workspace, peça o convite a um administrador da organização."}
              </p>
            </div>
          </li>
        </ul>

        <div className="flex flex-col-reverse sm:flex-row gap-2 sm:justify-end">
          <Button variant="ghost" onClick={() => concluir()}>
            Agora não
          </Button>
          <Button variant="outline" onClick={() => concluir("dashboard")}>
            Ver o checklist
          </Button>
          <Button onClick={() => concluir("companies")} className="gap-1.5">
            Explorar empresas
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}